# MapLibre compat entry

`@map-jr/map-jr-gl/maplibre-compat` uses the same API as MapLibre GL JS 6.21. Change the import, and your code and
plugins run with Map Jr. See [Move from MapLibre GL JS](../migrate/from-maplibre.md) for the steps.

```js
import {
  Map,
  Marker,
  NavigationControl,
} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13,
});
map.addControl(new NavigationControl());
new Marker().setLngLat([-74.0065, 40.7085]).addTo(map);
```

The [MapLibre GL JS documentation](https://maplibre.org/maplibre-gl-js/docs/) also applies to this entry. The sections
below describe only the additions and the differences.

## What to change in your code

- Write `await` before [`queryRenderedFeatures`](#queryrenderedfeatures) and `querySourceFeatures`.
- Write `await` before [`setStyle`](#setstyle), [`addImage`](#addimage) and `updateImage` instead of chaining a call to
  them. They return a promise, not the map.
- Call `supported()` before you create a map, if your app has its own message for a browser without WebGL2. The
  constructor does not throw an error.

See [Differences from MapLibre GL JS](maplibre-differences.md) for the complete list.

## Options of `new Map`

`new Map` accepts the options of MapLibre GL JS, and these options of Map Jr.:

| Name | Type | Default | Description |
|---|---|---|---|
| `fonts` | `FontFaces` | | [Web fonts](description.md#fonts) for the labels, such as `{'Open Sans': '/fonts/open-sans.woff2'}`. |
| `fontFamily` | `string` | `'"Noto Sans", "Helvetica Neue", Arial, sans-serif'` | The CSS font for labels without a font of their own. |
| `scaleFactor` | `number` | `1` | [Enlarges the labels and icons](description.md#scalefactor) of the map. |
| `loadingGrid` | `boolean \| string` | `false` | Shows [a grid](description.md#loadinggrid) while tiles load. |
| `nonce` | `string` | | The nonce of your [Content Security Policy](loading.md#content-security-policy). |
| `renderer` | `'auto' \| 'worker' \| 'main'` | `'auto'` | [Where the map draws](description.md#renderer). Set `'main'` if your app adds a custom layer. |
| [`strict`](#strict) | `boolean` | `false` | Throws an error for an option or a method that has no effect. |

These options have no effect: `canvasContextAttributes` except `antialias`, `logoPosition`, `fadeDuration`,
`pitchWithRotate: false`, `terrainSkirtLength` as a number, and `localIdeographFontFamily`. Set the projection in the
style, not as an option.

### `strict`

Set `strict: true` while you move an app. The map then throws an error where your code uses an option or a method that
has no effect.

## `Map`

The methods of MapLibre GL JS keep their names and arguments. A row that starts with "Only in this library" is an
addition of Map Jr.

<!-- ref:CompatMap:start -->
| Name | Type | Description |
|---|---|---|
| `on` | `<T extends keyof MapLayerEventType>(type: T, layerId: string \| string[], listener: (e: MapLayerEventType[T]) => void) => Subscription` | Adds a listener and returns a `Subscription`, as in MapLibre GL JS: `unsubscribe()` removes that listener, as `off` with the same arguments does. |
| `on` | `<T extends keyof MapEventType>(type: T, listener: (e: MapEventType[T]) => void) => Subscription` | Adds a listener and returns a `Subscription`, as in MapLibre GL JS: `unsubscribe()` removes that listener, as `off` with the same arguments does. |
| `on` | `(type: string, listener: (e: any) => void) => Subscription` | Adds a listener and returns a `Subscription`, as in MapLibre GL JS: `unsubscribe()` removes that listener, as `off` with the same arguments does. |
| `on` | `(type: string, layerId: string \| string[], listener: (e: any) => void) => Subscription` | Adds a listener and returns a `Subscription`, as in MapLibre GL JS: `unsubscribe()` removes that listener, as `off` with the same arguments does. |
| `once` | `<T extends keyof MapEventType>(type: T, listener: (e: MapEventType[T]) => void) => this` | Calls `listener` one time, for the next event of `type`, as in MapLibre GL JS. |
| `once` | `(type: string, listener: (e: any) => void) => this` | Calls `listener` one time, for the next event of `type`, as in MapLibre GL JS. |
| `once` | `<T extends keyof MapLayerEventType>(type: T, layerId: string \| string[], listener: (e: MapLayerEventType[T]) => void) => this` | Calls `listener` one time, for the next event of `type`, as in MapLibre GL JS. |
| `once` | `<T extends keyof MapEventType>(type: T, layerId?: string \| string[]) => Promise<MapEventType[T]>` | Calls `listener` one time, for the next event of `type`, as in MapLibre GL JS. |
| `once` | `(type: string, layerId?: string \| string[]) => Promise<any>` | Calls `listener` one time, for the next event of `type`, as in MapLibre GL JS. |
| `off` | `<T extends keyof MapLayerEventType>(type: T, layerId: string \| string[], listener: (e: MapLayerEventType[T]) => void) => this` | Removes a listener that `on` added, as in MapLibre GL JS. |
| `off` | `<T extends keyof MapEventType>(type: T, listener: (e: MapEventType[T]) => void) => this` | Removes a listener that `on` added, as in MapLibre GL JS. |
| `off` | `(type: string, listener: (e: any) => void) => this` | Removes a listener that `on` added, as in MapLibre GL JS. |
| `off` | `(type: string, layerId: string \| string[], listener: (e: any) => void) => this` | Removes a listener that `on` added, as in MapLibre GL JS. |
| `getSource` | `<T extends Source = Source>(id: string) => T \| undefined` | Returns the specification of the source with this id and the methods of its type, or `undefined` when the style has no such source. |
| `easeTo` | `(o: EaseToOptions, eventData?: EventData) => this` | Moves the camera to a view with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| [`setStyle`](#setstyle) | `(style: unknown, options?: StyleSwapOptions) => Promise<void>` | Replaces the style with a style URL or a style object, and returns a promise that settles when the new style has loaded. |
| `getStyle` | `() => StyleSpecification` | The style, as in MapLibre GL JS. |
| `cooperativeGestures` (read only) | `{enable(): void; disable: () => void; isEnabled: () => boolean; isActive: () => boolean; isBypassed: (event: MouseEvent \| PointerEvent \| WheelEvent) => boolean}` | As in MapLibre GL JS: with it on, the wheel zooms only with Ctrl (⌘ on a Mac), and one finger scrolls the page. |
| `getRenderWorldCopies` | `() => boolean` | Returns whether copies of the world are drawn beside it. |
| `setMinPitch` | `(p?: number \| null \| undefined) => Map` | Sets the smallest pitch that the user can reach, in degrees, from 0 to the largest pitch. |
| `getPixelRatio` | `() => number` | Returns the ratio of device pixels to CSS pixels that the canvas uses. |
| `queryTerrainElevation` | `(lngLat: LngLatLike) => number \| null` | Returns the elevation of the ground at a position in meters, multiplied by the exaggeration as in MapLibre GL JS, or `null` without 3D terrain. |
| `isSourceLoaded` | `(id: string) => boolean` | Whether the data of one source is loaded for the current view. |
| `setLight` | `(light: {anchor?: 'map' \| 'viewport'; position?: [number, number, number]; color?: string; intensity?: number}) => Map` | Sets the light on buildings: its anchor, position (distance, azimuth, polar angle), color and intensity. |
| `setSky` | `(sky?: Record<string, unknown> \| null \| undefined) => Map` | Sets the sky above the horizon and the fog on 3D terrain, or removes them with `null`. |
| `getSky` | `() => Record<string, unknown> \| null \| undefined` | The `sky` of the style: `undefined` when the style has none, and `null` after `setSky(null)` removed it. |
| `hasControl` | `(control: Control) => boolean` | Whether the map has this control. |
| `project` | `(lngLat: LngLatLike) => Point` | As in MapLibre, a `Point` with methods (`dist`, `sub`, …), not a plain object. |
| `version` (read only) | `string` | The version of this library, as the member `version` of a map of MapLibre GL JS. |
| `getTransformRequest` | `() => RequestTransform \| null` | The function that `setTransformRequest` or the option `transformRequest` set, or null, as in MapLibre GL JS 6.19. |
| `coveringTiles` | `(o: {tileSize: number; minzoom?: number; maxzoom?: number; roundZoom?: boolean}) => {canonical: {z: number; x: number; y: number; key: string}; wrap: number; overscaledZ: number; key: string}[]` | Returns the tiles that cover the view, as plain objects `{canonical: {z, x, y, key}, wrap, overscaledZ, key}`. |
| `calculateCameraOptionsFromTo` | `(from: LngLatLike, altitudeFrom: number, to: LngLatLike, altitudeTo?: number \| undefined) => {center: LngLat; elevation: number; zoom: number; pitch: number; bearing: number}` | The camera options that look from `from` at `altitudeFrom` meters to `to` at `altitudeTo` meters, as in MapLibre GL JS. |
| `calculateCameraOptionsFromCameraLngLatAltRotation` | `(cameraLngLat: LngLatLike, cameraAlt: number, bearing: number, pitch: number, roll?: number \| undefined) => object` | The camera options that put the camera at `cameraLngLat` and `cameraAlt` meters with this rotation, as in MapLibre GL JS. |
| `calculateAnchoredCameraOptions` | `(o: {anchorLocation: LngLatLike; anchorScreenPoint: PointLike; zoom?: number}) => {center: LngLat; zoom: number}` | The center and zoom that put `anchorLocation` at `anchorScreenPoint`, at `zoom` (default: the zoom of the map), as in MapLibre GL JS. |
| `setCenterClampedToGround` | `(clamped: boolean) => void` | With `false`, the map center keeps its height (`setCenterElevation`) instead of following the ground, as in MapLibre GL JS. |
| `getCenterClampedToGround` | `() => boolean` | Returns whether the map center follows the ground, `true` unless `setCenterClampedToGround(false)` was called. |
| `setVerticalFieldOfView` | `(fov: number, eventData?: EventData \| undefined) => Map` | Sets the camera's vertical field of view in degrees, from 0.1 to 150. |
| `getVerticalFieldOfView` | `() => number` | Returns the vertical field of view of the camera in degrees (36.87 by default). |
| `setCenterElevation` | `(elevation: number, eventData?: EventData \| undefined) => Map` | Sets the height of the map center in meters, as in MapLibre GL JS. |
| `showTileBoundaries` | `boolean` | Draws a red line around each tile, to debug a source. |
| `showPadding` | `boolean` | Draws the padding of the camera and the center of the map, to debug a layout. |
| `showCollisionBoxes` | `boolean` | Draws the collision box of each label and icon: blue where it is shown, and red where another one hides it. |
| `showOverdrawInspector` | `boolean` | Shows how often each pixel is drawn, from black to white. |
| `setTransformCameraUpdate` | `(fn?: ((tr: CameraLike) => CameraChanges \| undefined) \| null \| undefined) => Map` | A function that can change the camera before each frame. |
| `setAnisotropicFilterPitch` | `(pitch?: number \| null \| undefined) => Map` | Sets the pitch in degrees above which the far part of a raster map is sharper. |
| `getAnisotropicFilterPitch` | `() => number` | Returns the pitch in degrees above which raster tiles are filtered anisotropically (20 by default). |
| `setSourceTileLodParams` | `(maxZoomLevelsOnScreen: number, tileCountMaxMinRatio: number, sourceId?: string \| undefined) => Map` | Changes how detailed the tiles far from the camera are in a tilted view, for one source or all. |
| `setTransformConstrain` | `(fn?: ((lngLat: LngLat, zoom: number) => {center: LngLatLike; zoom: number}) \| null \| undefined) => Map` | Sets a function `fn(lngLat, zoom)` that returns the `{center, zoom}` to allow. |
| `setZoomSnap` | `(snap: number) => Map` | Sets the step of the zoom, as in MapLibre GL JS: above 0, a camera method ends at the nearest multiple of it. |
| `getZoomSnap` | `() => number` | Returns the step of the zoom that the option `zoomSnap` or `setZoomSnap` set, or 0 when the zoom does not snap. |
| `cameraForBounds` | `(bounds: LngLatBoundsInput, o?: {padding?: PaddingInput; maxZoom?: number; bearing?: number; offset?: PointLike} \| undefined) => {zoom: number; center: LngLat; bearing: number}` | Returns the center and zoom that fit `bounds` in the view. |
| `getMaxBounds` | `() => LngLatBounds \| null` | The box that the center stays in, as a `LngLatBounds`, or `null`. |
| `setEventedParent` | `(parent?: {fire(e: object): unknown; listens?(type: string): boolean} \| null \| undefined, data?: object \| (() => object) \| undefined) => Map` | Passes each event of the map to `parent.fire` too, with the fields of `data`. |
| `fire` | `(type: string \| {type: string}, data?: Record<string, unknown>) => void \| PromiseLike<unknown>` | Calls the listeners of the event `type` with `data` as the event, as in MapLibre GL JS. |
| `setMissingStyleImageResolver` | `(resolver: ((id: string) => void \| Promise<void>) \| null) => Map` | Sets a function that supplies images on demand, as in MapLibre GL JS. |
| [`addImage`](#addimage) | `(name: string, image: string \| ImageData \| StyleImageInterface \| object \| CanvasImageSource, options?: ImageOptions \| undefined) => Promise<Map>` | Adds an image for `icon-image` under `name`, and returns a promise of the map. The `object` has the members `width`, `height` and `data`. |
| `updateImage` | `(name: string, image: string \| ImageData \| StyleImageInterface \| object \| CanvasImageSource) => Promise<Map>` | Replaces the pixels of an image added earlier and keeps its options. The `object` has the members `width`, `height` and `data`. |
| `removeImage` | `(name: string) => Map` | Removes an image that `addImage` added. |
| `addControl` | `(control: Control, position?: ControlPosition \| undefined) => Map` | Adds a control to a corner of the map, as in MapLibre GL JS. |
| `addLayer` | `(layer: AddLayerObject, beforeId?: string \| undefined) => Map` | Adds a style layer below the layer `beforeId`, or on top when `beforeId` is left out, as in MapLibre GL JS. |
| `removeLayer` | `(id: string) => Map` | Removes a style layer, as in MapLibre GL JS. |
| `getStyleUrl` | `() => string \| null` | The URL of the style, or `null` when the style is an object. |
| `listens` | `(type: string) => boolean` | Whether the map has a listener for the event `type`, a listener for a layer included. |
| `addSource` | `(id: string, source: object) => Map` | Adds a source to the style, as in MapLibre GL JS. |
| `removeSource` | `(id: string) => Map` | Removes a source from the style, as in MapLibre GL JS. |
| `jumpTo` | `(o: Omit<CameraOptions, 'padding'> & {padding?: PaddingInput} & PreloadOption, eventData?: EventData \| undefined) => Map` | Moves the camera to a view without an animation, as in MapLibre GL JS. |
| `stop` | `() => Map` | Stops a running movement and the current gesture. |
| `preload` | `(view: CameraInput & {bounds?: LngLatBoundsInput; maxZoom?: number}, options?: {timeout?: number}) => Promise<boolean>` | Loads the tiles of a view before the camera goes there. |
| `fitBounds` | `(bounds: LngLatBoundsInput, o?: FitBoundsOptions, eventData?: EventData \| undefined) => Map` | Moves the camera to fit a box, as in MapLibre GL JS: it flies there as `flyTo` does, or eases there as `easeTo` does when `o` sets `linear`. |
| `fitScreenCoordinates` | `(p0: PointLike, p1: PointLike, bearing: number, o?: FitBoundsOptions, eventData?: EventData \| undefined) => Map` | Moves the map so that the box between the screen points `p0` and `p1` (CSS pixels) fills the view at `bearing`. |
| `flyTo` | `(o: Omit<CameraOptions, 'padding'> & {padding?: PaddingInput} & PreloadOption & object & `[`FlyOptions`](map.md#flyoptions)`, eventData?: EventData \| undefined) => Map` | Moves the camera along a curve that zooms out and back in, with the options of `flyTo` of MapLibre GL JS 6.17. The `object` has the members `duration`, `around`, `essential`, `offset` and `easing`. |
| `resize` | `(eventData?: EventData \| undefined) => Map` | Reads the size of the container again and resizes the map to it. |
| `setPadding` | `(padding: PaddingInput, eventData?: EventData \| undefined) => Map` | Sets the padding in CSS pixels: the space at the edges that other things cover, such as a side panel. |
| `getPadding` | `() => {top: number; right: number; bottom: number; left: number}` | Returns the padding of the map in CSS pixels, as `{top, right, bottom, left}`. |
| `setCenter` | `(center: LngLatLike, eventData?: EventData \| undefined) => Map` | Moves the map center to a position without an animation, as in MapLibre GL JS. |
| `setZoom` | `(zoom: number, eventData?: EventData \| undefined) => Map` | Sets the zoom level without an animation, as in MapLibre GL JS. |
| `setBearing` | `(bearing: number, eventData?: EventData \| undefined) => Map` | Sets the bearing in degrees without an animation, as in MapLibre GL JS. |
| `setPitch` | `(pitch: number, eventData?: EventData \| undefined) => Map` | Sets the pitch in degrees without an animation, as in MapLibre GL JS. |
| `setRoll` | `(roll: number, eventData?: EventData \| undefined) => Map` | Sets the roll in degrees (the turn of the camera about its line of sight) without an animation, as in MapLibre GL JS. |
| `resetNorth` | `(o?: {duration?: number} & PreloadOption, eventData?: EventData \| undefined) => Map` | Turns the map to bearing 0 with an animation of 1000 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| `resetNorthPitch` | `(o?: {duration?: number} & PreloadOption, eventData?: EventData \| undefined) => Map` | Turns the map to bearing 0 and pitch 0 with an animation of 1000 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| `panTo` | `(center: LngLatLike, o?: {duration?: number} & PreloadOption, eventData?: EventData \| undefined) => Map` | Moves the map center to a position with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| `panBy` | `(offset: [number, number], o?: {duration?: number} & PreloadOption, eventData?: EventData \| undefined) => Map` | Moves the map by `offset` in CSS pixels with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| `zoomTo` | `(zoom: number, o?: {duration?: number} & PreloadOption, eventData?: EventData \| undefined) => Map` | Changes the zoom level with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| `zoomIn` | `(o?: {duration?: number} & PreloadOption, eventData?: EventData \| undefined) => Map` | Increases the zoom level by 1 with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| `zoomOut` | `(o?: {duration?: number} & PreloadOption, eventData?: EventData \| undefined) => Map` | Decreases the zoom level by 1 with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| `rotateTo` | `(bearing: number, o?: {duration?: number} & PreloadOption, eventData?: EventData \| undefined) => Map` | Changes the bearing in degrees with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. |
| `snapToNorth` | `(o?: {duration?: number}, eventData?: EventData \| undefined) => Map` | Turns the map to bearing 0 when the bearing is less than the option `bearingSnap` (7 degrees by default) from north, as in MapLibre GL JS. |
| `getCameraTargetElevation` | `() => number` | Returns the elevation of the ground at the map center in meters, as `getCenterElevation` does. |
| `isZooming` | `() => boolean` | Whether the zoom level changes now, by the user or by a camera method. |
| `isRotating` | `() => boolean` | Whether the bearing changes now, by the user or by a camera method. |
| `isRolling` | `() => boolean` | Whether the roll changes now, by a camera method. |
| `isPitching` | `() => boolean` | Whether the pitch changes now, by the user or by a camera method. |
| `getCanvas` | `() => HTMLCanvasElement` | Returns the canvas that the map draws on. |
| `getCanvasContainer` | `() => HTMLElement` | Returns the container of the map. |
| `remove` | `() => void` | Removes the map and its controls from the page, as in MapLibre GL JS. |
| `redraw` | `() => Map` | Draws the map again in the next frame. |
| `style` (read only) | `object` | For wrappers that read the private `style` of MapLibre GL JS: `_loaded`, `updateImage`, and `tileManagers` (also `sourceCaches`) with the id, type and `vectorLayerIds` of each source. |
| `transform` (read only) | `object` | For wrappers that read the private `transform` of MapLibre GL JS: `center`, `zoom`, `bearing`, `pitch`, `roll`, `elevation` and `isPaddingEqual`, as a copy of the camera. |
| `getTransformForUpdate` | `() => object` | The camera that wrappers such as react-map-gl read. The `object` has the members `center`, `zoom`, `bearing`, `pitch`, `roll`, `elevation`, `padding` and `isPaddingEqual`. |
| `getLight` | `() => {anchor?: string; position?: number[]; color?: string; intensity?: number}` | Returns the fields of the light that the style sets, or `{}` when the style has no light. |
| `getLayersOrder` | `() => string[]` | Returns the ids of the style layers, from the bottom layer up. |
| `getPaintProperty` | `(layerId: string, name: string) => unknown` | Returns the value of a paint property as the style sets it, or `undefined` when the style does not set it. |
| `getLayoutProperty` | `(layerId: string, name: string) => unknown` | Returns the value of a layout property as the style sets it, or `undefined` when the style does not set it. |
| `getFilter` | `(layerId: string) => unknown` | Returns the filter of a style layer, or `undefined` when it has none. |
| `moveLayer` | `(id: string, beforeId?: string \| undefined) => Map` | Moves a style layer below the layer `beforeId`, or to the top when `beforeId` is left out. |
| `getSprite` | `() => `[`SpriteInput`](description.md#spriteinput)`[]` | Returns the sprites of the style as `{id, url}` objects. |
| `addSprite` | `(id: string, url: string) => Map` | Adds a sprite sheet with an id and a URL to the style, as in MapLibre GL JS. |
| `removeSprite` | `(id: string) => Map` | Removes the sprite sheet with this id from the style. |
| `getGlyphs` | `() => string \| null` | Returns the `glyphs` URL of the style, or `null`. |
| `setGlyphs` | `(url: string \| null) => Map` | Sets the `glyphs` URL of the style. |
| `getFontFaces` | `() => Record<string, unknown> \| null` | Returns the `font-faces` of the style, or `null` when the style has none. |
| `setFontFaces` | `(faces: Record<string, unknown> \| null) => Map` | Replaces the `font-faces` of the style, or removes them with `null`. |
| `setFeatureState` | `(feature: FeatureIdentifier, state: Record<string, unknown>) => Map` | Merges `state` into the feature state of one feature. |
| `getFeatureState` | `(feature: FeatureIdentifier) => Record<string, unknown>` | Returns the feature state of one feature. |
| `getImage` | `(name: string) => object \| undefined` | Returns `{data, pixelRatio, sdf}` and the other options of an image that `addImage` added, or `undefined`. |
| `listImages` | `() => string[]` | Returns the names of all images: the icons of each sprite, and the images from `addImage`. |
| `loadImage` | `(url: string) => Promise<{data: ImageBitmap}>` | Fetches and decodes the image at a URL, and returns a promise of `{data}` with an `ImageBitmap`, as in MapLibre GL JS. |
| `querySourceFeatures` | `(sourceId: string, options?: QuerySourceFeatureOptions) => GeoJSONFeature[] & PromiseLike<GeoJSONFeature[]>` | Returns a promise of the source's features in the current view. |
| [`queryRenderedFeatures`](#queryrenderedfeatures) | `(geometry?: PointLike \| [PointLike, PointLike] \| RenderedQueryOptions, options?: RenderedQueryOptions) => MapGeoJSONFeature[] & PromiseLike<MapGeoJSONFeature[]>` | Returns a promise of the features at a point or in a box of the screen, with the top layer first. |
| `refreshTiles` | `(sourceId: string) => Map` | Loads the tiles of a source again, for example after the data behind its URL changed. |
| `dragPan` (read only) | `InteractionHandler` | A drag with the mouse or one finger moves the map. |
| `scrollZoom` (read only) | `InteractionHandler` | The scroll wheel and the trackpad zoom the map. |
| `doubleClickZoom` (read only) | `InteractionHandler` | A double click or a double tap zooms in by one level. |
| `dragRotate` (read only) | `InteractionHandler` | A drag with the right mouse button, or with Ctrl and the left one, turns and tilts the map. |
| `touchZoomRotate` (read only) | `TouchZoomRotateHandler` | A pinch with two fingers zooms and turns the map. |
| `touchPitch` (read only) | `InteractionHandler` | A drag up or down with two fingers tilts the map. |
| `keyboard` (read only) | `InteractionHandler` | The arrow keys, `+` and `-` move, turn and zoom the map while it has the focus. |
| `boxZoom` (read only) | `InteractionHandler` | Shift and drag draws a box, and the map zooms to it. |
| `renderer` | `'worker' \| 'main' \| undefined` | Only in this library: the thread that draws the map, `'worker'` or `'main'`, or `undefined` until the map has chosen it. |
| `setPixelRatio` | `(ratio?: number \| null \| undefined) => Map` | Sets the number of canvas pixels for each CSS pixel. |
| `setTransformRequest` | `(fn: RequestTransform \| null) => Map` | Sets or removes the function that changes each request (for example, to add a header). |
| `setCursor` | `(cursor: string) => Map` | Only in this library: sets the CSS cursor over the map, such as `'pointer'` over something that the user can click. |
| `getCenter` | `() => LngLat` | Returns the map center. |
| `getZoom` | `() => number` | Returns the zoom level. |
| `getBearing` | `() => number` | Returns the bearing in degrees clockwise from north. |
| `getPitch` | `() => number` | Returns the pitch in degrees from straight down. |
| `getRoll` | `() => number` | Returns the roll in degrees: the turn of the camera about its line of sight. |
| `getMinZoom` | `() => number` | Returns the smallest zoom level that the user can reach. |
| `getMaxZoom` | `() => number` | Returns the largest zoom level that the user can reach. |
| `getContainer` | `() => HTMLElement` | Returns the element that holds the map. |
| `toBlob` | `(type?, quality?: number) => Promise<Blob>` | Only in this library: returns a promise of the map as an image. |
| `loaded` | `() => boolean` | Returns `true` when the style and the tiles of the view are complete. |
| `isMoving` | `() => boolean` | Whether the camera moves now, by the user or by a camera method. |
| `unproject` | `(point: {x: number; y: number} \| [number, number]) => LngLat` | Converts a point of the screen, in CSS pixels from the top left corner of the map, to a position. |
| `isLocationOccluded` | `(lngLat: LngLatLike) => boolean` | Only in this library: whether 3D terrain or the far side of the globe hides a position. |
| `getBounds` | `() => LngLatBounds` | Returns the smallest box that contains the visible map. |
| `setRenderWorldCopies` | `(copies?: boolean \| null \| undefined) => Map` | Sets whether copies of the world are drawn beside it, as in MapLibre GL JS. |
| `setScaleFactor` | `(scale: number) => Map` | Only in this library: enlarges the labels and icons of the map, as the option `scaleFactor`. |
| `setLoadingGrid` | `(grid: string \| boolean) => Map` | Only in this library: sets the faint grid where the map has no tile to draw yet (the option `loadingGrid`). |
| `setMinZoom` | `(z?: number \| null \| undefined) => Map` | Sets the smallest zoom level that the user can reach. |
| `setMaxZoom` | `(z?: number \| null \| undefined) => Map` | Sets the largest zoom level that the user can reach. |
| `setMaxPitch` | `(p?: number \| null \| undefined) => Map` | Sets the largest pitch that the user can reach, in degrees. |
| `getCenterElevation` | `() => number` | Returns the height of the map center in meters. |
| `getMaxPitch` | `() => number` | Returns the largest pitch that the user can reach, in degrees. |
| `getMinPitch` | `() => number` | Returns the smallest pitch that the user can reach, in degrees. |
| `setMaxBounds` | `(bounds?: LngLatBoundsInput \| null \| undefined) => Map` | Keeps the map center inside a box (`[[west, south], [east, north]]`), or lifts the restriction with `null`. |
| `isStyleLoaded` | `() => boolean` | Whether the style has loaded. |
| `areTilesLoaded` | `() => boolean` | Whether the tiles of the current view have loaded. |
| `triggerRepaint` | `() => void` | Draws the map again in the next frame. |
| `setProjection` | `(projection?: ProjectionSpecification \| null \| undefined) => Map` | Sets the projection of the style to `'mercator'`, `'globe'`, `'identity'`, `'equal-earth'`, `'equirectangular'`, `'albers'`, `'lambert-conformal-conic'` or the name of a projection of `addProjection`. |
| `getProjection` | `() => ProjectionSpecification \| undefined` | The projection of the style as it was given (`undefined` when the style has none), as in MapLibre GL JS. |
| `removeFeatureState` | `(target: {source: string; sourceLayer?: string; id?: string \| number}, key?: string \| undefined) => Map` | Removes one key of a feature's state, a feature's whole state (no `key`), or all state of a source (no `id`). |
| `getGlobalState` | `() => Record<string, unknown>` | The values `global-state` expressions read: the style's `state` defaults with anything set since. |
| `setGlobalStateProperty` | `(name: string, value: unknown) => Map` | Sets a global state value, or returns it to the style's default with `null`. |
| `setTerrain` | `(terrain: {source: string; exaggeration?: number} \| null) => Map` | Turns 3D terrain on (`{source, exaggeration}`, naming a raster-dem source) or off (`null`). |
| `setSprite` | `(url: string \| `[`SpriteInput`](description.md#spriteinput)`[] \| null) => Map` | Replaces the sprites of the style, or removes them with `null`. |
| `getTerrain` | `() => {source: string; exaggeration?: number} \| null` | Returns the `terrain` of the style, or `null` when the map has no 3D terrain. |
| `getLayer` | `(id: string) => any` | Returns the style layer with this id as an object of the style specification (`id`, `type`, `paint`, `layout` and the others), or `undefined`. |
| `setLayerZoomRange` | `(id: string, minzoom?: number \| null \| undefined, maxzoom?: number \| null \| undefined) => Map` | Changes the zooms at which a layer is drawn, without a new style. |
| `setPaintProperty` | `(layerId: string, name: string, value: unknown) => Map` | Sets a paint property of a layer. |
| `setLayoutProperty` | `(layerId: string, name: string, value: unknown) => Map` | Sets a layout property of a layer. |
| `setFilter` | `(layerId: string, filter: unknown) => Map` | Sets the filter of a style layer. |
| `removeControl` | `(control: Control) => Map` | Removes a control that `addControl` added. |
| `addFonts` | `(faces: FontFaces) => Map` | Only in this library: loads more web fonts for labels after the map is created. |
| `hasImage` | `(name: string) => boolean` | Whether the map has an image with this name, from `addImage` or from a sprite. |
| `queryFeatures` | `(at?: FeaturePlace \| LngLatLike \| `[`FeatureOptions`](map.md#featureoptions)`, o?: `[`FeatureOptions`](map.md#featureoptions)`) => Promise<`[`RenderedFeature`](types.md#renderedfeature)`[]>` | Only in this library: returns a promise of the features that the style layers draw, the top one first. |
| `querySource` | `(sourceId: string, at?: FeaturePlace \| LngLatLike \| `[`SourceOptions`](map.md#sourceoptions)`, o?: `[`SourceOptions`](map.md#sourceoptions)`) => Promise<`[`QueriedFeature`](types.md#queriedfeature)`[]>` | Only in this library: returns a promise of the features in the data of a source. |
| `queryElevation` | `(at: LngLatLike \| {x: number; y: number}, options?: {source?: string; zoom?: number}) => Promise<number \| null>` | Only in this library: returns a promise of the ground's height in meters at a position. |
| `getAttributions` | `() => string[]` | Only in this library: returns the attribution of each source, which can contain HTML. |
<!-- ref:CompatMap:end -->

## `queryRenderedFeatures`

`queryRenderedFeatures` and `querySourceFeatures` return a promise. Without `await`, the result can lack features. The
same code with `await` also runs with MapLibre GL JS.

```js
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 15,
});
map.on('click', async event => {
  const buildings = await map.queryRenderedFeatures(event.point, {
    layers: ['building'],
  });
  console.log(buildings.length);
});
```

## `setStyle`

`setStyle` replaces the style. The promise resolves when the new style has loaded.

```ts
setStyle(
  style: string | StyleSpecification,
  options?: {
    diff?: boolean;
    transformStyle?: (
      previous: StyleSpecification,
      next: StyleSpecification,
    ) => StyleSpecification
  },
): Promise<void>
```

```js
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});

async function showDark() {
  await map.setStyle('https://styles.map-jr.org/1/openfreemap-dark.json');
  console.log(map.getStyle().layers.length);
}
```

The new style replaces the sources and layers that your code added with `addSource` and `addLayer`. To keep them, copy
them into the new style in `transformStyle`.

## `addImage`

`addImage` also accepts an SVG string or the URL of an image, so you do not need `loadImage`. An SVG image is sharp on
every screen.

```js
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13,
});
const pin =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#d6453d"/></svg>';

map.on('load', async () => {
  await map.addImage('station', pin);
  map.addSource('stations', {
    type: 'geojson',
    data: {type: 'Point', coordinates: [-74.0065, 40.7085]},
  });
  map.addLayer({
    id: 'stations',
    type: 'symbol',
    source: 'stations',
    layout: {'icon-image': 'station'},
  });
});
```

## `plugin()`

`plugin` adds a MapLibre plugin to a map of the main API. Pass the result in [`plugins`](description.md#plugins) of the
description.

```js
import {createMap} from '@map-jr/map-jr-gl';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  plugins: [
    plugin(
      map => {
        const draw = new TerraDraw({
          adapter: new TerraDrawMapLibreGLAdapter({map}),
          modes: [new TerraDrawPolygonMode()],
        });
        draw.start();
        draw.setMode('polygon');
        return () => draw.stop();
      },
      {key: 'terra-draw'},
    ),
  ],
});
```

The first argument is a control object, such as `MapboxOverlay` of deck.gl, or a function that receives the map. The
function returns another function that removes the plugin.

| Option | Type | Default | Description |
|---|---|---|---|
| `key` | `string` | | A name for the plugin. Set it when your code creates the function again at each render. |
| `position` | `'top-left' \| 'top-right' \| 'bottom-left' \| 'bottom-right'` | `'top-right'` | The corner of a control. |

## Other exports

These exports work as in MapLibre GL JS:

| Export | Description |
|---|---|
| `Marker`, `Popup` | See [Markers and popups](../guide/markers-and-popups.md). |
| `NavigationControl`, `ScaleControl`, `GeolocateControl`, `FullscreenControl`, `TerrainControl`, `GlobeControl`, `AttributionControl`, `LogoControl` | See [Controls](../guide/controls.md). |
| `LngLat`, `LngLatBounds`, `MercatorCoordinate`, `Point`, `EdgeInsets` | Positions and distances. |
| `addProtocol`, `removeProtocol` | See [`addProtocol`](exports.md#addprotocol). |
| `addProjection`, `removeProjection`, `importScriptInWorkers` | See [`addProjection`](exports.md#addprojection). |
| `setWorkerUrl`, `getWorkerUrl`, `setWorkerCount`, `getWorkerCount` | See [Loading](loading.md) for the worker files. |
| `now`, `setNow`, `restoreNow`, `isTimeFrozen` | The clock of the animations. |
| `Hash` | Keeps the view in the URL, as the option `hash` does. |
| `config` | The settings `WORKER_URL`, `REGISTERED_PROTOCOLS` (to read) and `MAX_PARALLEL_IMAGE_REQUESTS` (no effect). |
| `createTileMesh`, `EXTENT` | Help a custom layer to cover a tile. |
| `Evented`, `AJAXError`, `GeolocateEvent`, `GPUInitializationError` | Classes for events and errors. |
| `GeoJSONSource`, `VectorTileSource`, `RasterTileSource`, `RasterDEMTileSource`, `ImageSource`, `VideoSource`, `CanvasSource` | The types of sources. They work with `instanceof`. |
| `getVersion`, `MapLibreMap` | The version, and another name of `Map`. |
| `prewarm`, `clearPrewarmedResources`, `setMaxParallelImageRequests`, `getMaxParallelImageRequests`, `setRTLTextPlugin`, `getRTLTextPluginStatus` | No effect. Map Jr. does not need them. |

## Exports only in Map Jr.

MapLibre GL JS does not have these exports:

| Export | Description |
|---|---|
| `supported` | Returns `false` in a browser without WebGL2. |
| `configure` | Sets [how the library loads](exports.md#configure). |
| `plugin` | [Adds a plugin to a map of the main API](#plugin). |
| `InteractionHandler` | The class of `map.dragPan` and the other gestures. |

The default export is an object with all of these names. The entry also exports the types of MapLibre GL JS, such as
`MapOptions`, `StyleSpecification` and `MapMouseEvent`.

## `setTrustedTypesPolicy`

On a page with [Trusted Types](loading.md#trusted-types), pass your own policy to `setTrustedTypesPolicy`.
`Popup.setHTML` then uses the policy to check the HTML:

```js
import {setTrustedTypesPolicy} from '@map-jr/map-jr-gl/maplibre-compat';
import DOMPurify from 'dompurify';

// Some browsers do not have Trusted Types.
if (window.trustedTypes) {
  setTrustedTypesPolicy(
    window.trustedTypes.createPolicy('my-app', {
      createHTML: html => DOMPurify.sanitize(html),
      createScriptURL: url => url,
    }),
  );
}
```

## Missing exports

An import of one of these names fails in your build:

<!-- exports:start -->
**A type here, not a value** (12): `ErrorEvent`, `MapBoxZoomEvent`, `MapContextEvent`, `MapLibreEvent`, `MapMouseEvent`,
`MapMovementEvent`, `MapProjectionEvent`, `MapSourceDataEvent`, `MapStyleDataEvent`, `MapStyleImageMissingEvent`,
`MapTouchEvent`, `MapWheelEvent`.

**Not exported** (22): `BoxZoomHandler`, `CooperativeGesturesHandler`, `DoubleClickZoomHandler`, `DragPanHandler`,
`DragRotateHandler`, `FullscreenEvent`, `GeolocateErrorEvent`, `GeolocatePositionEvent`, `KeyboardHandler`,
`MapStyleLoadEvent`, `MapTerrainEvent`, `MarkerClickEvent`, `MarkerDragEvent`, `PopupEvent`, `ScrollZoomHandler`,
`Style`, `TwoFingersTouchPitchHandler`, `TwoFingersTouchRotateHandler`, `TwoFingersTouchZoomHandler`,
`TwoFingersTouchZoomRotateHandler`, `addSourceType`, `getGlobalDispatcher`.

<!-- exports:end -->

## See also

- [Move from MapLibre GL JS](../migrate/from-maplibre.md)
- [Move to the main API](../migrate/compat-to-main-api.md)
- [Wrappers and plugins](../migrate/wrappers.md), for react-map-gl and other wrappers
