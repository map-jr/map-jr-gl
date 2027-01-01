# Messages

Each error and warning of the library starts with `[map-jr-gl]` and a code, such as `E1846`. This page gives the text
of each code. A placeholder such as `<source name>` stands for a value that the message fills in. The package has the
same texts in `dist/messages.json` (each code with its kind and its texts), so that a log can be read without network.

The development build prints the code and the text. The production build prints the code, the address
`https://map-jr.org/e/<number>` and the values of the placeholders in their order, each with its name, for example
`[map-jr-gl] E1163 https://map-jr.org/e/1163 what="tile" url="https://example.com/1/2/3.pbf" reason="HTTP 404"`. A string
prints in quotes, and a number without. The section of each code gives the names. The server renderer
(`@map-jr/map-jr-gl/server`) and the standalone files print the full text.

Each section starts with tags for the kind of the message (`Error` or `Warning`), for its entry, and for `Development build only` where the message exists only in the development build. Where the two builds print different text, the section shows the text of each build under a label, `Production build` or `Development build`.

An error of the library that has a code in its message also carries the code in its field `code`, such as
`error.code === 'E63'`. The field is set when the error is thrown, when a promise rejects with it, and in the
`event.error` of an `error` event.

The field is set in both builds and in both entries (`@map-jr/map-jr-gl` and
`@map-jr/map-jr-gl/maplibre-compat`), and `name` stays `Error`. An error with no code, such as one from the browser,
has no `code`. Test the field and not the text, because the text differs between the builds.

A code stays the same in later versions. When a message is removed, its section stays here with the version after which
it was removed, and the code is not used again.

<!-- messages:start -->
## E0

`Warning` `Main API` `Development build only`

```text
<call>: the container has height 0, so the map shows nothing. Give the container a height in CSS.
```

## E1300

`Warning` `Server renderer`

```text
the server render draws no image "<imageName>", because <cause>. The map loads it in the browser.
```

## E3500

`Error` `Server renderer`

```text
server render: "<option name>" is <size>, which is above the limit of <MAX_SIZE> pixels. Pass a <option name> of at most <MAX_SIZE>.
```

## E13500

`Error` `Server renderer`

```text
renderToImage(): "pixelRatio" is <pixelRatio>. Pass a number greater than 0, for example pixelRatio: 2.
```

```text
renderToImage(): "pixelRatio" is <pixelRatio>. Pass a number greater than 0, for example pixelRatio: 2.
```

## E23500

`Error` `Server renderer`

```text
renderToImage(): "<option>" <side> times "pixelRatio" <ratio> is <pixels> pixels, which is above the limit of <MAX_SIZE>. Pass a smaller "<option>" or "pixelRatio".
```

## E1

`Warning` `Main API` `Development build only`

```text
interactiveLayers: the style has no layer "<layer id>". Write the id of a layer of the style or of "layers".
```

## E2

`Warning` `Main API` `Development build only`

```text
the layer "<layer id>" uses the source "<source id>", which the map does not have. A key of "data" makes a source only while it is in "data": keep "<source id>" in "data", or remove the layer.
```

## E3

`Warning` `Main API` `Development build only`

```text
queryFeatures(): the style has no layer "<layer id>". In "layers" of the query, write the id of a layer of the style or of "layers" of the description.
```

## E503

`Error` `Main API`

`Production build`

```text
[map-jr-gl] <method>(): E503 https://map-jr.org/e/503 options=…
```

`Development build`

```text
<method>(): the third argument is <options>. Pass {limit, offset}, for example clusterLeaves(sourceId, clusterId, {limit: 50, offset: 100}).
```

## E3203

`Warning` `Server renderer`

```text
server render: the image source "<source>" is not drawn, because the request for <url> found no image (HTTP 404 or 204). Check the "url" of the source.
```

## E3303

`Warning` `Server renderer`

```text
<fn>(): the option "<field>" is not known and has no effect. Did you mean "<near>"? Remove it or write one of the documented options.
```

```text
<fn>(): the option "<field>" is not known and has no effect. Remove it or write one of the documented options.
```

## E13303

`Warning` `Server renderer`

```text
<fn>(): the server render has no option "<field>", so it has no effect. The map adds overlays, markers, popups and controls in the browser, after the first view. Remove "<field>" from the options.
```

## E14603

`Warning` `Main API`

`Production build`

```text
[map-jr-gl] E14603 https://map-jr.org/e/14603 id=… source=…
```

`Development build`

```text
data: the feature "<id>" of the source "<source>" has Point coordinates that are not two finite numbers [lng, lat], and it is left out. Write for example coordinates: [-74.01, 40.70].
```

## E4

`Warning` `Main API` `Development build only`

```text
querySource(): the style has no source "<source id>". Write the id of a source of the style or of "sources".
```

## E2004

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E2004 https://map-jr.org/e/2004 layer=… source=…
```

`Development build`

```text
removeSource: the layer "<id>" uses the source "<id>". Remove the layer first.
```

## E2404

`Warning` `Server renderer`

```text
renderElement(): attributes.<attribute> is dropped, because the element already has the attribute "<lower>" from the description or from an earlier entry. Remove it from attributes or change the description.
```

## E3204

`Error` `Server renderer`

```text
server render: "allowHosts" refuses <url>, because only an http: or https: URL of a listed host, or a data: URL, passes. Write an http: or https: URL of a host in "allowHosts", or a data: URL.
```

## E4104

`Warning` `Main API` `Development build only`

```text
<call>: "occludedOpacity" has an effect only on a marker, so a popup keeps its full opacity. Remove "occludedOpacity", or remove "popup: true".
```

## E5304

`Error` `Compat entry` `Development build only`

```text
setLight(): "<wrong>" is not a property of the light, or does not take this value. "anchor" is "map" or "viewport", "position" is three numbers, a property that ends in "color" takes a color, and one that ends in "intensity" takes a number from 0 to 1. An expression must not read a feature.
```

## E14104

`Warning` `Main API` `Development build only`

```text
<call>: "occludedOpacity" is <opacity>, which is not a number from 0 to 1. Write for example occludedOpacity: 0.2, or occludedOpacity: 1 to keep the marker fully shown.
```

## E15304

`Error` `Compat entry` `Development build only`

```text
setLight(): the light is not an object. Pass an object such as {"intensity": 0.3}.
```

## E5

`Warning` `Main API` `Development build only`

```text
layers: the layer "<layer id>" has before: "<before id>", but the style has no layer "<before id>", so the layer goes on top. Write the id of a layer of the style.
```

## E205

`Warning` `Compat entry` `Development build only`

```text
map.painter does not exist in @map-jr/map-jr-gl/maplibre-compat. To check for WebGL, use supported(); a failed start fires "error" with a GPUInitializationError.
```

## E4105

`Warning` `Both entries` `Development build only`

```text
scaleFactor <scale>: the factor must be a number above 0, so the map uses 1. Pass a number such as 1.5.
```

## E10205

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10205 https://map-jr.org/e/10205 status=…
```

`Development build`

```text
The map cannot start: WebGL2 is not available (<status>).
```

```text
The map cannot start: WebGL2 is not available.
```

## E6

`Warning` `Main API` `Development build only`

```text
layers: the layer "<layer id>" uses the source "<source id>", which the style does not have. Add "<source id>" to "sources", or give its GeoJSON as "<source id>" in "data".
```

## E206

`Warning` `Compat entry` `Development build only`

```text
<member> is private state of MapLibre GL JS and does not exist in @map-jr/map-jr-gl/maplibre-compat. <advice>
```

## E706

`Error` `Vue component`

`Production build`

```text
[map-jr-gl] E706 https://map-jr.org/e/706 message=…
```

`Development build`

```text
<MapJr>: the server render failed, and the page has no first view. The map draws in the browser. The cause: <cause>
```

## E2106

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E2106 https://map-jr.org/e/2106 source=…
```

`Development build`

```text
The source "<source>":
```

## E3206

`Warning` `Server renderer`

```text
server render: the font URLs <urls> has no @font-face in the first view. Give an absolute http:, https: or data: URL whose host is in "allowHosts", and at most 64 fonts. The labels use the fallback font until the map loads it.
```

## E3306

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E3306 https://map-jr.org/e/3306 id=…
```

`Development build`

```text
server render: the layer "<id>" has a line-blur that differs between features, and the SVG draws every line of a tile with the blur of its first feature. The map draws each feature with its own blur. To draw the same in both, use a blur that depends on the zoom only.
```

## E10206

`Warning` `Compat entry` `Development build only`

```text
<member> is not available in @map-jr/map-jr-gl/maplibre-compat. Remove the use, or see docs/migrate/maplibre-differences.md for what replaces it.
```

## E4107

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E4107 https://map-jr.org/e/4107 projection=… center=… parallels=… defaultCenter=… defaultParallels=…
```

`Development build`

```text
The projection "<projection>" cannot take the center [<center>] and the parallels [<parallels>], so it uses the center [<defaultCenter>] and the parallels [<defaultParallels>]. Give "center" as [longitude, latitude] and "parallels" as two latitudes between -90 and 90 whose sum is not 0.
```

## E5407

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E5407 https://map-jr.org/e/5407 id=…
```

`Development build`

```text
addSource: the source "<id>" has no "type". Add the type, such as "geojson" or "vector".
```

## E15407

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E15407 https://map-jr.org/e/15407 id=…
```

`Development build`

```text
removeSource: the style has no source with the id "<id>". Call getSource("<id>") first to check.
```

## E8

`Warning` `Main API` `Development build only`

```text
update(): "<option>" changed, but it is read only when the map is made. To move the map, change "view" or call moveTo().
```

```text
update(): "<option>" changed, but it is read only when the map is made. To change it, destroy the map and make a new one.
```

## E208

`Warning` `Compat entry` `Development build only`

```text
<method>(): the feature has no "id". Give the source features an id, or set "promoteId" on the source.
```

## E3208

Removed after 0.12.0.

`Warning` `Server renderer`

```text
server render: the server render draws 3D terrain as a flat map, and the map draws the terrain in the browser. This warning is written once. Without terrain (terrain: null), the render writes no warning.
```

## E13208

`Warning` `Server renderer`

```text
server render: the server render draws the projection "<known>" as a flat Mercator map, and the map draws it in the browser. This warning is written once. With the projection {type: "mercator"}, the render writes no warning.
```

```text
server render: the server render draws a projection of addProjection as a flat Mercator map, and the map draws it in the browser. This warning is written once. With the projection {type: "mercator"}, the render writes no warning.
```

## E9

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E9 https://map-jr.org/e/9
```

`Development build`

```text
queryFeatures(): the place is not {x, y} or [lng, lat].
```

```text
queryFeatures(): <place> is not a place. Write a point of the screen {x, y}, a position [lng, lat], or a rectangle [{x, y}, {x, y}].
```

## E1009

`Warning` `Main API` `Development build only`

```text
<layer>: "text-writing-mode" has "vertical", and this library draws the text horizontal <why>. Remove "vertical" from the property.
```

## E1709

`Warning` `Compat entry`

`Production build`

```text
[map-jr-gl] E1709 https://map-jr.org/e/1709 fov=…
```

`Development build`

```text
setVerticalFieldOfView(<fov>): the field of view is not a number. Pass degrees from 0.1 to 150.
```

## E10

`Error` `Main API`

The first argument of `querySource()` is the id of a source of the style, as a string. The call does not throw: the returned promise rejects with this error, so a call without `await` or `.catch()` shows it as an unhandled rejection.

`Production build`

```text
[map-jr-gl] E10 https://map-jr.org/e/10
```

`Development build`

```text
querySource(): the first argument is not the id of a source.
```

```text
querySource(): <first argument> is not the id of a source. Write querySource("id", at, options) with the id of a source of the style.
```

## E110

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E110 https://map-jr.org/e/110
```

`Development build`

```text
The WebGL context was lost again. Call remove() and create the map again later.
```

## E210

`Warning` `Compat entry` `Development build only`

```text
setTransformCameraUpdate: the function changed the camera of a movement. This library draws that camera only when the movement ends (react-map-gl: onMove did not set viewState to e.viewState). To keep the map in a region, use the option maxBounds.
```

## E5410

`Warning` `Main API` `Development build only`

```text
layers: the layer "<layer>" has before: <before>, but the style has no layer of that type, so the layer goes on top. Write {type: "symbol"} with the type of a layer of the style, or the id of a layer.
```

## E11510

`Warning` `Compat entry` `Development build only`

```text
<type>: the option <n> has no effect. Remove it; see "Options with no effect" in docs/migrate/maplibre-differences.md.
```

## E11

`Warning` `Main API` `Development build only`

```text
querySource(): "<option>" has an effect only in a query at a point or a position. This query ignores it.
```

## E2011

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E2011 https://map-jr.org/e/2011 pitch=…
```

`Development build`

```text
setAnisotropicFilterPitch(<pitch>): the pitch is not from 0 to 180. Pass degrees from 0 to 180, or null for the default (20).
```

## E3711

`Warning` `Server renderer`

```text
server render: <where> has the key <key>, which the server render does not read, so it has no effect. Did you mean "<near>"? Write one of <keys>.
```

```text
server render: <where> has the key <key>, which the server render does not read, so it has no effect. Write one of <keys>.
```

## E5511

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E5511 https://map-jr.org/e/5511 ratio=… w=… h=… largest=…
```

`Development build`

```text
pixelRatio <ratio>: a canvas of <w> × <h> pixels is larger than this device can draw, so the map uses <largest>. Pass a smaller pixelRatio, or make the container smaller.
```

## E13711

`Warning` `Server renderer`

```text
server render: "<k>" in <where> is <x>, so the render ignores it. Write <example>.
```

## E15511

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E15511 https://map-jr.org/e/15511 field=… given=…
```

`Development build`

```text
toBlob(): "<field>" is <given>. Pass a number above 0, or leave it out for that of the map.
```

## E23711

`Warning` `Server renderer`

```text
server render: <where> is <wrongValue>, so the render ignores it. Write an object, for example {"precision": 2}.
```

## E25511

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E25511 https://map-jr.org/e/25511 imageWidth=… imageHeight=… largestRatio=…
```

`Development build`

```text
toBlob(): an image of <imageWidth> × <imageHeight> pixels is larger than this device can draw. Pass a "pixelRatio" of at most <largestRatio>, or a smaller "width" and "height".
```

## E33711

`Warning` `Server renderer`

```text
server render: <where> is <wrongValue>, so the render ignores it. Write true, or an object such as {"precision": 2}.
```

## E35511

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E35511 https://map-jr.org/e/35511
```

`Development build`

```text
toBlob(): an image with a "width", a "height" or a "pixelRatio" has no custom layers. Call toBlob() without them to have the custom layers in the image.
```

## E45511

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E45511 https://map-jr.org/e/45511 o=…
```

`Development build`

```text
toBlob(): the arguments are one object. Write toBlob({type: '<o>', quality: 0.8}).
```

## E55511

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E55511 https://map-jr.org/e/55511 width=… height=…
```

`Development build`

```text
toBlob(): an image of <width> × <height> CSS pixels has no size. Pass a "width" and a "height" of at least 1. Without them, the image has the size of the map, which is 0 while its container is hidden.
```

## E65511

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E65511 https://map-jr.org/e/65511 limit=… what=…
```

`Development build`

```text
toBlob(): the image is not complete after <LIMIT> seconds, because <what> is still loading. Look for its requests in the network panel of the browser, and call toBlob() again when they work.
```

## E12

`Warning` `Main API` `Development build only`

```text
querySource(): "<option>" is not an option of querySource, which reads the tile data of one source. To find what the style layers draw, call queryFeatures(at, {layers}).
```

```text
queryFeatures(): "<option>" is not an option of queryFeatures, which finds what the style layers draw. To read the tile data of a source, call querySource(sourceId, at, options).
```

## E1612

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E1612 https://map-jr.org/e/1612 sourceId=…
```

`Development build`

```text
The contour source "<sourceId>" has no "thresholds", so it draws no lines. Give it intervals for each zoom level, for example "thresholds": {"11": [200, 1000], "14": [50, 200]}.
```

## E1712

`Warning` `Main API` `Development build only`

```text
style: the root property "centerAltitude" has no effect, as in MapLibre GL JS, which does not read it. Remove the property.
```

## E2412

`Warning` `Main API` `Development build only`

```text
interactive: the value of "<gesture>" is not true or false, so the gesture stays on. Write true or false.
```

```text
interactive: "<gesture>" is not a gesture, so it has no effect. Write one of dragPan, scrollZoom, dragRotate, doubleClickZoom, touchZoomRotate, touchPitch, keyboard or boxZoom.
```

## E3212

`Warning` `Server renderer`

An elevation tile of 3D terrain failed (an HTTP error, a refusal of `allowHosts`, a limit of the render, an image that does not decode). The render goes on and draws the ground of that tile from the level above, or at sea level, as the map does where it has no heights. The message is shown once for each render and names the first tile.

```text
server render: the elevation tile <url> of the source "<source>" was not loaded, so the render draws its ground from the level above or at sea level, and the map loads it in the browser. Check the "tiles" or "url" of the source and "allowHosts". The error: <reason>
```

## E13

`Warning` `Main API` `Development build only`

```text
<method>(): "radius" has an effect only in a query at a point or a position. This query ignores it.
```

## E1613

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E1613 https://map-jr.org/e/1613 sourceId=…
```

`Development build`

```text
The source "<sourceId>" is not an object. Give it an object with "type", or remove it from "sources".
```

## E2513

Removed after 0.11.0.

`Warning` `Server renderer`

```text
server render: the pitch is <pitch>, and the server render draws the first view flat, as if the pitch were 0, until #395. The map in the browser uses the pitch. When that is intended, nothing needs to change.
```

## E11613

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E11613 https://map-jr.org/e/11613 index=…
```

`Development build`

```text
The layer at index <index> of "layers" is not an object. Give it an object with "id" and "type", or remove it.
```

## E14

`Warning` `Main API` `Development build only`

```text
images: a layer gives the parameter "<parameter>" to the image "<image id>", but that image has no slot {{<parameter>}}, so the parameter has no effect. Write {{<parameter>}} in the SVG of "<image id>" in "images", or remove the parameter.
```

## E214

`Warning` `Main API` `Development build only`

```text
<call>: a marker takes "offset" as a pair, [x, y], so a number or an object with a pair for each anchor has no effect. Write a pair, or add "popup: true".
```

## E1214

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E1214 https://map-jr.org/e/1214 source=…
```

`Development build`

```text
queryElevation(): the style has no "raster-dem" source "<source>". Name a source of type "raster-dem".
```

## E3814

Removed after 0.12.0.

`Warning` `Main API` `Development build only`

```text
<layer>: "<property>" has no effect, because this library does not draw roof shapes yet and the roof stays flat. Remove the property.
```

## E4114

`Warning` `Main API` `Development build only`

```text
<call>: "preload" is <preload>, which is not a number of milliseconds of 0 or more, true or false, so the camera does not wait for the tiles. Write for example preload: 1000, or preload: true for up to 1000 ms.
```

## E5114

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E5114 https://map-jr.org/e/5114 projection=… longitude=… latitude=…
```

`Development build`

```text
addProjection(): forward() of the converter that the projection handler of the workers made for the projection <projection> does not give two finite numbers at the longitude <longitude> and the latitude <latitude>. Check the script of importScriptInWorkers() that calls self.setProjectionHandler(). The map draws on the main thread.
```

## E11214

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E11214 https://map-jr.org/e/11214
```

`Development build`

```text
queryElevation(): the style has no "raster-dem" source. Add a source of type "raster-dem" to the style.
```

## E13814

`Warning` `Main API` `Development build only`

```text
<layer>: "fill-extrusion-roof-shape" has no effect on the globe, which cuts each tile to the sphere, so the roofs stay flat. The roof shapes show where the map draws Mercator, from zoom 12. Remove the property, or use the projection "mercator".
```

## E14114

`Warning` `Compat entry` `Development build only`

`preload` of a camera method of the compat entry is not a number of milliseconds of 0 or more, `true` or `false`. The camera does not wait.

```text
<call>(): "preload" is <preload>, which is not a number of milliseconds of 0 or more, true or false, so the camera does not wait for the tiles. Write for example preload: 1000, or preload: true for up to 1000 ms.
```

## E23814

`Warning` `Server renderer`

```text
server render: the layer "<layerId>" sets "fill-extrusion-roof-shape", and the server render draws only the flat footprint of a fill-extrusion layer, so it has no roof shape. The map draws the roof shapes in the browser. This warning is written once.
```

## E33814

`Warning` `Main API` `Development build only`

```text
<layer>: "<property>" is below 0 or above 360, so the map draws the roof as if the direction were not set. Write a bearing from 0 to 360 degrees. MapLibre GL JS rejects the style.
```

```text
<layer>: "<property>" is below 0, so the map draws the roof at its default height. Write a height of 0 or more. MapLibre GL JS rejects the style.
```

## E43814

`Warning` `Main API` `Development build only`

```text
<layer>: "fill-extrusion-roof-shape" is <shape>, which is not a roof shape, so the map draws a flat roof. Write one of <shapeNames>.
```

## E415

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E415 https://map-jr.org/e/415 input=… ms=…
```

`Development build`

```text
the request to <input> did not finish within <ms> ms.
```

## E216

`Error` `Both entries` `Development build only`

```text
custom(): write custom({key: "my-control", element}) or custom({key: "my-control", onAdd(map) { return element; }, onRemove() {}}).
```

## E316

`Warning` `Both entries` `Development build only`

```text
addProtocol("pmtiles"): the library reads pmtiles:// URLs itself and does not use this protocol. Remove the addProtocol call.
```

## E217

`Error` `Main API`

`Production build`

```text
[map-jr-gl] <method>(): E217 https://map-jr.org/e/217 id=…
```

`Development build`

```text
<method>(): "<id>" is not a GeoJSON source of the style.
```

## E10017

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E10017 https://map-jr.org/e/10017 workerVersion=… pageVersion=…
```

`Development build`

```text
The worker file is version <worker version> and the page file is version <__VERSION__>. Serve map-jr-gl-worker.js from the same version of the package as the page file, or pass `workerUrl` with the URL of that file.
```

## E20017

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E20017 https://map-jr.org/e/20017 message=…
```

`Development build`

```text
The map cannot be shown: <message>.
```

## E30017

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E30017 https://map-jr.org/e/30017 message=…
```

`Development build`

```text
The map cannot be shown: <message>. Call supported() before you make a map, and show other content when it returns false.
```

## E1618

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E1618 https://map-jr.org/e/1618 list=…
```

`Development build`

```text
Skipping unsupported layer types: <list>
```

## E1519

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E1519 https://map-jr.org/e/1519
```

`Development build`

```text
styles(): the control works only in the controls of a map of the main API (createMap).
```

## E11519

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E11519 https://map-jr.org/e/11519
```

`Development build`

```text
styles(): "entries" is empty. Write styles({entries: [{label: "Streets", style: "https://…/style.json"}, …]}).
```

## E20

`Warning` `Main API` `Development build only`

```text
The description has "glyphs". That field was removed and has no effect: the map loads the glyph files of the style. Remove "glyphs" from the description. To draw text with the fonts of the browser, remove "glyphs" from the style.
```

## E1020

`Warning` `Compat entry` `Development build only`

```text
setTransformConstrain has no effect: the function needs the map to draw on the main thread. Pass renderer: 'main' to new Map().
```

## E4420

`Warning` `Main API` `Development build only`

```text
<layer>: "line-dasharray" has <count> values, and the map draws the first 16. Write 16 values or fewer.
```

## E5120

`Warning` `Compat entry` `Development build only`

```text
new Map(): the option transformCameraUpdate has no effect. Create the map with renderer: "main" and pass the function to map.setTransformCameraUpdate().
```

## E21

`Warning` `Main API` `Development build only`

```text
points(): the record <record> has no position of two finite numbers, so it is left out. Make "lngLat" return [lng, lat] for each record.
```

## E121

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E121 https://map-jr.org/e/121 image=…
```

`Development build`

```text
the style: the image "<image name>" did not load. Give an SVG document or the URL of an image that the page can read.
```

## E1021

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E1021 https://map-jr.org/e/1021 sourceId=…
```

`Development build`

```text
setSourceTileLodParams: there is no source "<sourceId>". Add the source first, or leave out the ID for all sources.
```

## E1621

`Warning` `Both entries` `Development build only`

```text
The option pixelRatio is <ratio>. Give a number above 0, or leave it out to follow devicePixelRatio.
```

## E5321

`Warning` `Main API` `Development build only`

```text
<map-jr>: the element has no attribute "<attribute>", so it has no effect. Write "<right>".
```

## E10121

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10121 https://map-jr.org/e/10121
```

`Development build`

```text
The texture of the images is full, so this image and the images after it are not drawn. Use fewer or smaller images. (An SVG template is drawn one time for each different set of values.)
```

## E15321

`Warning` `Main API` `Development build only`

```text
<map-jr>: the element has no property "<property>", so it has no effect. Write "<right>".
```

## E20121

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E20121 https://map-jr.org/e/20121 image=…
```

`Development build`

```text
images: the image "<image name>" did not load. Give an SVG document or the URL of an image that the page can read.
```

## E25321

`Warning` `Main API` `Development build only`

```text
<map-jr>: the element has no attribute "<attribute>", so it has no effect. To turn the option off, write "<right>". The option is on without an attribute.
```

## E30121

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E30121 https://map-jr.org/e/30121 image=… maxVariants=…
```

`Development build`

```text
The image "<image>" has more than <MAX_VARIANTS> different sets of values for its slots, and the others are not drawn. Give its slots values from a small set.
```

## E35321

`Warning` `Main API` `Development build only`

```text
<map-jr>: the element has no attribute "<attribute>", so it has no effect. Set the property "<property>" of the element in a script.
```

## E40121

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E40121 https://map-jr.org/e/40121 image=… message=…
```

`Development build`

```text
The image "<image>" cannot be drawn with the values of its slots (<message>). Check that the SVG is well-formed, also with a value in each slot.
```

## E45321

`Warning` `Main API` `Development build only`

```text
<attribute> cannot be read, so the element ignores it. Write the longitude and the latitude with a comma between them, for example lng-lat="13.4,52.52".
```

```text
<attribute> cannot be read, so the element ignores it. Write "center", "top", "bottom", "left", "right" or a corner such as "top-left".
```

```text
<attribute> cannot be read, so the element ignores it. Write the distance to the right and down in pixels, for example offset="0,-10".
```

```text
<attribute> cannot be read, so the element ignores it. Write a number from 0 to 1.
```

## E50121

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E50121 https://map-jr.org/e/50121 image=…
```

`Development build`

```text
the style: the image "<image name>" did not load. Give an SVG document or the URL of an image that the page can read.
```

## E55321

`Warning` `Main API` `Development build only`

```text
<problem>, so the map does not show it. Put the element into <map-jr> and give it a position, for example lng-lat="13.4,52.52".
```

## E65321

`Warning` `Main API` `Development build only`

```text
moveTo(): "easing" is <easing>, which is not a curve, so the camera moves with the default one. Write 'linear', 'ease' or 'ease-out', or a function from the time (0 to 1) to the progress (0 to 1).
```

## E95321

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E95321 https://map-jr.org/e/95321 code=…
```

`Development build`

```text
geolocate(): the browser gave no position (code <code>). Check that the location service of the device is on, and try again.
```

## E105321

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E105321 https://map-jr.org/e/105321 source=…
```

`Development build`

```text
setTerrain: the style has no source with the id "<source>". Add a source of the type "raster-dem" with that id first.
```

## E115321

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E115321 https://map-jr.org/e/115321 z=… maxZoom=…
```

`Development build`

```text
setMinZoom(<z>): the zoom must be between -2 and the largest zoom, <maxZoom>. Pass a value in that range, or raise the largest zoom with setMaxZoom first.
```

## E125321

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E125321 https://map-jr.org/e/125321 z=… minZoom=…
```

`Development build`

```text
setMaxZoom(<z>): the zoom must not be below the smallest zoom, <minZoom>. Pass a larger value, or lower the smallest zoom with setMinZoom first.
```

## E22

`Warning` `Main API` `Development build only`

```text
globalState: the value of "<key>" is not JSON (a function, a class instance, NaN or a cycle), so the style cannot read it as it is. Give a string, a number, a boolean, an array or a plain object.
```

## E10022

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10022 https://map-jr.org/e/10022 why=…
```

`Development build`

```text
The query has no answer: the map <why>.
```

## E23

`Warning` `Main API` `Development build only`

```text
moveTo(): "fitPadding" and "fitMaxZoom" have an effect only with "bounds", so this call ignores them. To set the padding of the map, give "padding" in the description.
```

## E24

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E24 https://map-jr.org/e/24 url=…
```

`Development build`

```text
the request to <to> was aborted.
```

## E524

`Warning` `Main API` `Development build only`

```text
the description has no field "<field>", so the map ignores it. Check the spelling against MapDescription in docs/reference/description.md, or remove "<field>".
```

## E10524

`Warning` `Main API` `Development build only`

```text
the description has no field "extend", so the map ignores it. Write "sources", "layers" and "terrain" at the root of the description.
```

## E25

`Error` `Server renderer`

```text
server render: "<option name>" is <option value>. Pass a number that is 0 (no limit) or more.
```

## E1425

`Warning` `Server renderer`

```text
server render: "darkModeSelector" is <selector>, which is not a CSS selector of at most 200 characters without <, >, {, }, ;, @, \ or a comment, so it matches nothing and the first view is light, as the map is. Pass a CSS selector that matches an ancestor of the map while the page is dark, for example darkModeSelector: ".dark".
```

## E1925

`Warning` `Compat entry` `Development build only`

```text
<call>: this class of MapLibre GL JS exists for instanceof checks only, so it has no effect. Use map.dragPan, map.scrollZoom and the other handlers of the map.
```

## E10025

`Error` `Server renderer`

```text
server render: "allowHosts" is <allowHosts>. Pass a list of host names without a scheme, a port or a path, for example ["tiles.example.com"].
```

## E20025

`Error` `Server renderer`

```text
server render: the host of <url> is not in "allowHosts". Add "<hostname>" to "allowHosts" if the render can request it.
```

## E22825

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E22825 https://map-jr.org/e/22825 projection=…
```

`Development build`

```text
addProjection(): the projection <projection> has a "tileMatrixSet", so its tiles come in this projection and "glsl" has no effect. Leave out "tileMatrixSet" to reproject Mercator tiles with "glsl".
```

## E30025

`Error` `Server renderer`

```text
server render: the requests took longer than the "timeout" of <total> ms; the request to <first> was not complete. Pass a larger "timeout", or 0 for no limit.
```

## E32825

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E32825 https://map-jr.org/e/32825 projection=… longitude=… latitude=…
```

`Development build`

```text
addProjection(): forward() of the projection <projection> does not give two finite numbers at the longitude <longitude> and the latitude <latitude>. It must give [x, y] in meters for each longitude from -180 to 180 and each latitude between -90 and 90 (degrees).
```

## E40025

`Error` `Server renderer`

```text
server render: the request to <first> took longer than the "requestTimeout" of <each> ms. Pass a larger "requestTimeout", or 0 for no limit.
```

## E42825

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E42825 https://map-jr.org/e/42825 projection=… compilerLog=…
```

`Development build`

```text
The GLSL of the projection "<projection>" of addProjection() does not compile, so the map draws "mercator": <compilerLog> Write the body of a function that reads the floats lng and lat (degrees) and returns a vec2 with the x and y of forward().
```

## E50025

`Error` `Server renderer`

```text
server render: the request to <first> was redirected more than 5 times.
```

## E52825

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E52825 https://map-jr.org/e/52825 projection=… error=…
```

`Development build`

```text
addProjection(): forward() of the projection <projection> threw "<error>". It must give [x, y] in meters for each longitude from -180 to 180 and each latitude from -90 to 90 (degrees).
```

## E60025

`Error` `Server renderer`

```text
server render: the response of <first> is larger than "maxBytes" (<max> bytes). Pass a larger "maxBytes", or leave the source out of the style.
```

## E826

`Warning` `Main API` `Development build only`

```text
<map-jr>: the attribute <attribute> cannot be read, so the element ignores it. Write a number, for example zoom="11".
```

```text
<map-jr>: the attribute <attribute> cannot be read, so the element ignores it. Write the longitude and the latitude with a comma between them, for example center="13.4,52.52".
```

```text
<map-jr>: the attribute <attribute> cannot be read, so the element ignores it. Write "mercator", "globe", "equal-earth", "equirectangular", "identity" or the name of a projection of addProjection, for example "EPSG:3413".
```

## E1926

`Warning` `Compat entry` `Development build only`

```text
addSourceType("<type>"): custom source types are not supported, so no source of this type works. Use a "geojson" source or addProtocol() for the data.
```

## E10826

`Warning` `Main API` `Development build only`

```text
<map-jr>: the element has no style, so it shows no map. Write the URL of a style in the attribute "map-style", or set the property "mapStyle".
```

## E20826

`Warning` `Main API` `Development build only`

```text
<map-jr>: the attribute "map-style" was removed and the element has no "mapStyle", so the map keeps the style that it has. To change the style, give another URL in "map-style" or set "mapStyle".
```

## E30826

`Error` `Server renderer`

```text
renderElement(): "<attribute name>" is not the name of an attribute. Give names such as "id", "class" or "style".
```

## E40826

`Error` `Server renderer`

```text
renderElement(): the server render failed, and the element has no first view. The map draws in the browser. The cause: <cause>
```

## E50826

`Error` `Server renderer`

```text
renderElement(): "<attribute name>" is not the name of an attribute that the element can have: an event handler attribute runs script. Give names such as "id", "class" or "style".
```

## E3227

`Warning` `Both entries`

An image of `images` or of the style can come from another party, and the server render goes into a page, so the server writes only the elements and attributes of an SVG image that draw. See "images" in docs/reference/server.md.

`Production build`

```text
[map-jr-gl] E3227 https://map-jr.org/e/3227 image=… parts=…
```

`Development build`

```text
server render: the image "<image>" is drawn without <parts> of its SVG, because the server render keeps only the elements and attributes that draw, and nothing that could run script or load a document in the page. The map draws the whole image in the browser. To draw the same in both, write the image with drawing elements and attributes only, for example fill="#f00" in place of a <style>.
```

## E129

`Warning` `React component` `Development build only`

```text
MapImage "<image name>" is not inside MapJr, so no map gets the image. Put it into the children of MapJr.
```

## E1729

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E1729 https://map-jr.org/e/1729 projection=…
```

`Development build`

```text
addProjection(): the name <projection> has no colon. Name the projection like "EPSG:3413" or "custom:mollweide": names without a colon are for the built-in projections.
```

## E5229

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E5229 https://map-jr.org/e/5229 unset=…
```

`Development build`

```text
setSky(): "<unset>" has no value. Leave the property out, or give it a value.
```

## E10129

`Warning` `React component` `Development build only`

```text
MapImage "<image name>" has no image: its content has no <svg> element. Give an <svg> element as the content, or the URL of an image as "src".
```

## E11729

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E11729 https://map-jr.org/e/11729 projection=…
```

`Development build`

```text
addProjection(): a projection named <projection> is registered already. Call removeProjection(<projection>) first, or use another name.
```

## E20129

`Warning` `Vue component` `Development build only`

```text
MapImage "<image name>" is not inside MapJr, so no map gets the image. Put it into the content of MapJr.
```

## E21729

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E21729 https://map-jr.org/e/21729 projection=…
```

`Development build`

```text
addProjection(): the projection <projection> needs a converter "projection" with forward() and inverse(), as proj4('EPSG:4326', <projection>) gives, and either a "tileMatrixSet" with an "origin" [x, y] and an "extentAtZoom0" above 0 (tiles in this projection) or a string "glsl" with the body of forward() in GLSL (Mercator tiles that the map reprojects).
```

## E30129

`Warning` `Vue component` `Development build only`

```text
MapImage "<image name>" has no image: its content has no <svg> element. Write an <svg> in its slot, or give the URL of an image as "src".
```

## E51729

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E51729 https://map-jr.org/e/51729 projection=…
```

`Development build`

```text
GeoJSON sources in the projection "<projection>" are drawn in the wrong place: the projection has no "definition", or the tile workers have no projection handler. Pass "definition" to addProjection(), and load a script that calls self.setProjectionHandler() with importScriptInWorkers() before the map is created.
```

## E61729

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E61729 https://map-jr.org/e/61729 projection=… reason=…
```

`Development build`

```text
The projection handler of the tile workers failed for the projection "<projection>" (<reason>). GeoJSON sources in it are drawn in the wrong place.
```

## E71729

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E71729 https://map-jr.org/e/71729 url=… error=…
```

`Development build`

```text
importScriptInWorkers(): the tile workers could not run <url> (<error>). Check that the URL answers with a script that runs without an error in a worker. A worker has no window or document, so the script can use only what a worker has, such as self.setProjectionHandler().
```

## E81729

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E81729 https://map-jr.org/e/81729 projection=…
```

`Development build`

```text
removeProjection(): the name <projection> has no colon, so it is a built-in projection, which cannot be removed. Pass the name that addProjection() registered.
```

## E30

`Warning` `Main API` `Development build only`

```text
hoverState: a feature of the layer "<layer id>" has no id, so it gets no feature state "hover". Give the features ids, or set "promoteId" of the source to a property that has one, or "generateId: true" for the source.
```

```text
hoverState: a feature of the layer "<layer id>" has no id, so it gets no feature state "hover". Write a numeric id for each feature into the tiles when you build them, or set "promoteId" of the source to a property that has one.
```

## E1630

`Warning` `Both entries` `Development build only`

```text
configure(): tileWorkers: <n> has no effect while a map uses the <count> tile workers that exist. Call configure() before the first map is created, or destroy every map first.
```

## E3830

`Warning` `Main API` `Development build only`

```text
<where>: <why> The style specification does not allow this, so the map draws what it can. Correct it as the style specification requires.
```

```text
<where>: <why>. The style specification does not allow this, so the map draws what it can. Correct it as the style specification requires.
```

## E2732

`Warning` `Both entries`

The map draws the first 1000 characters of a label, because the time to break a text into lines grows with the square of its length. MapLibre GL JS shapes the whole text.

`Production build`

```text
[map-jr-gl] E2732 https://map-jr.org/e/2732
```

`Development build`

```text
text-field: a label has more than 1000 characters, so the map draws its first 1000. Shorten the text that "text-field" gives.
```

## E3232

`Warning` `Main API` `Development build only`

```text
darkModeSelector: <selector> is not a CSS selector that the map and the first view of the server can read, so it matches nothing and colorScheme 'auto' is light. Write a selector of at most 200 characters without <, >, {, }, ;, @, \ or a comment, for example ".dark".
```

## E13232

`Warning` `Main API` `Development build only`

```text
darkModeSelector has an effect only with colorScheme: 'auto', and colorScheme is <scheme>, so the map ignores the selector. Write colorScheme: 'auto', or remove darkModeSelector.
```

## E2033

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E2033 https://map-jr.org/e/2033 id=… ref=…
```

`Development build`

```text
The layer "<id>": "ref" names "<ref>", which is not a layer that has no "ref" of its own. Name such a layer, or give "type" and "source".
```

## E2233

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E2233 https://map-jr.org/e/2233 method=… image=… length=… width=… height=… expected=…
```

`Development build`

```text
<method>("<image name>"): the data has <length> values, but an image of <width>×<height> needs <expected> (width × height × 4, RGBA). Pass an array of that length.
```

## E6033

`Warning` `Server renderer`

A tile that only `symbol-height-offset` needs does not fit into "maxTiles", or its request fails. The render goes on without it. The message is shown once for each source of a render.

```text
server render: a tile of the source "<source>" that only "symbol-height-offset" needs is left out, so the render can lack a raised symbol: <reason>. Pass a larger "maxTiles" (0 sets no limit), or check the "tiles" or "url" of the source and "allowHosts".
```

## E1634

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E1634 https://map-jr.org/e/1634
```

`Development build`

```text
The workers sent 200 different warnings. Later ones are not shown.
```

## E2434

`Warning` `Server renderer`

```text
server render: the layer "<layerId>" is not drawn, because the server render does not draw <kind>. The map draws it in the browser. To leave it out of the server render without this warning, set overrides: {"<layerId>": {hidden: true}}.
```

## E4435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E4435 https://map-jr.org/e/4435 fn=… type=… type=…
```

`Development build`

```text
<fn>(): the source has "type": <type>. Pass a source object of type "Tile", or leave "type" out.
```

```text
<fn>(): the source has "type": <type>. Pass a source object of type "<kind>", or leave "type" out.
```

## E14435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E14435 https://map-jr.org/e/14435 at=…
```

`Development build`

```text
querySource(): the place <at> is not a tile {z, x, y}, a rectangle [west, south, east, north] with west <= east, or a position [lng, lat]. Pass one of these.
```

## E24435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E24435 https://map-jr.org/e/24435 fn=… what=… needed=… zoom=… maxTiles=… lowerZoom=… smaller=…
```

`Development build`

```text
<fn>(): <what> <needed> tiles at zoom <zoom>, more than "maxTiles" (<maxTiles>). Pass <lowerZoom>a smaller rectangle or a larger "maxTiles".
```

```text
<fn>(): <what> <needed> tiles at zoom <zoom>, more than "maxTiles" (<maxTiles>). Pass <lowerZoom>a larger "spacing" or a shorter line or a larger "maxTiles".
```

## E34435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E34435 https://map-jr.org/e/34435 count=… maxSamples=… fewer=…
```

`Development build`

```text
queryElevation(): the call has <count> samples, more than "maxSamples" (<maxSamples>). Pass a larger "spacing", a shorter line or a larger "maxSamples".
```

```text
queryElevation(): the call has <count> samples, more than "maxSamples" (<maxSamples>). Pass fewer positions or a larger "maxSamples".
```

## E44435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E44435 https://map-jr.org/e/44435
```

`Development build`

```text
queryElevation(): "at" is not a position [lng, lat], a list of positions or a GeoJSON LineString. Pass one of these.
```

## E54435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E54435 https://map-jr.org/e/54435 fn=… failed=… first=…
```

`Development build`

```text
<fn>(): every tile of the call failed (<failed>). The first failure: <first>
```

## E64435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E64435 https://map-jr.org/e/64435 fn=… total=…
```

`Development build`

```text
<fn>(): the call took longer than the "timeout" of <total> ms. Pass a larger "timeout", or 0 for no limit.
```

## E74435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E74435 https://map-jr.org/e/74435 fn=… refused=…
```

`Development build`

```text
<fn>(): "allowHosts" refuses <refused>. Add its host to "allowHosts", or write an http: or https: URL of a listed host.
```

## E84435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E84435 https://map-jr.org/e/84435 fn=… option=… amount=…
```

`Development build`

```text
<fn>(): "<option>" is <amount>. Pass a number that is 0 (no limit) or more.
```

## E104435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E104435 https://map-jr.org/e/104435 spacing=…
```

`Development build`

```text
queryElevation(): "spacing" is <spacing>. Pass a distance in meters above 0, or leave "spacing" out to sample the vertices only.
```

## E114435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E114435 https://map-jr.org/e/114435 tile=… minzoom=…
```

`Development build`

```text
querySource(): the tile <tile> is below the "minzoom" (<minzoom>) of the source. Pass a tile of zoom <minzoom> or more.
```

## E124435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E124435 https://map-jr.org/e/124435 shown=… reason=…
```

`Development build`

```text
queryElevation(): the tile <shown> could not be decoded (<reason>). The built-in decoder reads PNG and lossless WebP; pass "decodeImage" for another format.
```

## E134435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E134435 https://map-jr.org/e/134435 fn=… allowHosts=…
```

`Development build`

```text
<fn>(): "allowHosts" is <allowHosts>. Pass a list of host names without a scheme, a port or a path, for example ["tiles.example.com"].
```

## E144435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E144435 https://map-jr.org/e/144435 fn=… requested=…
```

`Development build`

```text
<fn>(): the request to <requested> was redirected more than 5 times.
```

## E154435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E154435 https://map-jr.org/e/154435 radius=…
```

`Development build`

```text
querySource(): "radius" is <radius>. Pass a number that is 0 (no limit) or more.
```

## E164435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E164435 https://map-jr.org/e/164435 fn=… type=…
```

`Development build`

```text
<fn>(): the source is not an object. Pass a source object of type "Tile", as in a style.
```

```text
<fn>(): the source is not an object. Pass a source object of type "<kind>", as in a style.
```

## E174435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E174435 https://map-jr.org/e/174435 to=…
```

`Development build`

```text
the request to <to> was aborted.
```

## E194435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E194435 https://map-jr.org/e/194435 fn=… what=… needed=… zoom=… hardTiles=… lowerZoom=… smaller=…
```

`Development build`

```text
<fn>(): <what> <needed> tiles at zoom <zoom>, more than the <HARD_TILES> that "maxTiles: 0" allows. Pass <lowerZoom>a smaller rectangle.
```

```text
<fn>(): <what> <needed> tiles at zoom <zoom>, more than the <HARD_TILES> that "maxTiles: 0" allows. Pass <lowerZoom>a larger "spacing" or a shorter line.
```

## E204435

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E204435 https://map-jr.org/e/204435 count=… fewer=…
```

`Development build`

```text
queryElevation(): the call has <count> samples, more than the 1000000 that "maxSamples: 0" allows. Pass a larger "spacing", a shorter line.
```

```text
queryElevation(): the call has <count> samples, more than the 1000000 that "maxSamples: 0" allows. Pass fewer positions.
```

## E1436

`Error` `Both entries`

The decoder of MapLibre Tiles rejected the bytes of a tile, which are cut off or not in the encoding "mlt". The tile is not drawn, and the other tiles of the source are not affected.

`Production build`

```text
[map-jr-gl] E1436 https://map-jr.org/e/1436 source=… reason=…
```

`Development build`

```text
The source "<source>" has a tile that is not valid MapLibre Tiles (<reason>). The map skips this tile. Check that the tiles of the source are in the encoding "mlt".
```

## E3936

Removed after 0.14.0.

`Warning` `Main API` `Development build only`

```text
<call>: "fly.preload" is <preload>, which is not a number of milliseconds of 0 or more, true or false. Write for example fly: {preload: 1000}, or fly: {preload: true} for up to 2000 ms.
```

## E238

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E238 https://map-jr.org/e/238 projection=…
```

`Development build`

```text
The style has the projection <t>, which is not supported, so the map uses "mercator".
```

## E1438

Removed after 0.11.0.

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E1438 https://map-jr.org/e/1438 source=…
```

`Development build`

```text
The source "<source name>" has encoding "mlt". MapLibre Tiles are not supported; use tiles with encoding "mvt".
```

## E4438

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E4438 https://map-jr.org/e/4438 source=…
```

`Development build`

```text
queryElevation(): the style has no "raster-dem" source "<source>". Name a source of type "raster-dem".
```

## E14438

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E14438 https://map-jr.org/e/14438
```

`Development build`

```text
queryElevation(): the style has no "raster-dem" source. Add a source of type "raster-dem" to the style.
```

## E24438

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E24438 https://map-jr.org/e/24438
```

`Development build`

```text
queryElevation(): the map was removed before the heights were read.
```

## E34438

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E34438 https://map-jr.org/e/34438
```

`Development build`

```text
queryElevation(): the style did not load, so the map has no "raster-dem" source to read. Fix the style, and call queryElevation() again.
```

## E539

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E539 https://map-jr.org/e/539
```

`Development build`

```text
The style has no list "layers". Give a style object with "version", "sources" and "layers", or its URL.
```

## E1139

`Warning` `Main API` `Development build only`

```text
<where>: a layer of this type has no such property in the style specification, so the map ignores it. Write "<near>".
```

```text
<where>: a layer of this type has no such property in the style specification, so the map ignores it. Check the name in the style specification, or remove it.
```

## E5239

`Error` `Compat entry` `Development build only`

```text
setSky(): "<wrong>" is not a property of the sky, or does not take this value. A property that ends in "-color" takes a color, and one that ends in "-blend" or "-intensity" takes a number from 0 to 1. An expression must not read a feature.
```

## E11139

`Error` `Compat entry` `Development build only`

```text
<where>: unknown property "<property>". The map draws the layer without it, but MapLibre GL JS rejects the style. Write "<near>".
```

```text
<where>: unknown property "<property>". The map draws the layer without it, but MapLibre GL JS rejects the style. Check the name in the style specification, or remove it.
```

## E15239

`Error` `Compat entry` `Development build only`

```text
setSky(): the sky is not an object. Pass an object such as {"sky-color": "#88c6fc"}, or call setSky() to remove it.
```

## E40

`Warning` `Main API` `Development build only`

```text
colorScheme: <scheme> is not a color scheme, so the map uses the light colors. Write 'auto', 'light' or 'dark'.
```

## E1640

`Error` `Server renderer`

```text
server render: the options have no "center" and no "zoom", and no "bounds". Pass "center" and "zoom", for example center: [-74.0065, 40.7085], zoom: 14, or pass "bounds".
```

## E2040

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E2040 https://map-jr.org/e/2040 id=… type=… maxRuns=…
```

`Development build`

```text
layer "<id>": in the order of "<type>-sort-key", the features of a tile form more than <MAX_RUNS> runs with the same "line-dasharray", so the key orders the features only within each value. Give the features of one value keys next to each other, or make a layer for each value.
```

## E5040

`Error` `Server renderer`

```text
renderToImage(): "attribution" is <own>. Pass true for the attribution of the sources, or a string or a list of strings with your own.
```

## E5240

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E5240 https://map-jr.org/e/5240 unset=…
```

`Development build`

```text
setLight(): "<unset>" has no value. Leave the property out, or give it a value.
```

## E11640

`Error` `Server renderer`

```text
server render: the options have "zoom" but no "center", and no "bounds". Pass "center" and "zoom", for example center: [-74.0065, 40.7085], zoom: 14, or pass "bounds".
```

## E21640

`Error` `Server renderer`

```text
server render: the options have "center" but no "zoom", and no "bounds". Pass "center" and "zoom", for example center: [-74.0065, 40.7085], zoom: 14, or pass "bounds".
```

## E241

`Warning` `Compat entry` `Development build only`

```text
setWorkerUrl(): this is the worker file of MapLibre GL JS or a blob: URL, which this library cannot use. Remove the call; the library finds map-jr-gl-worker.js itself.
```

## E541

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E541 https://map-jr.org/e/541
```

`Development build`

```text
colorScheme(): the control works only in the controls of a map of the main API (createMap).
```

## E1241

`Warning` `Module for Nuxt`

`Production build`

```text
[map-jr-gl] E1241 https://map-jr.org/e/1241 keys=…
```

`Development build`

```text
nuxt.config: the module @map-jr/map-jr-gl/nuxt has the options "cache", "preload" and "image.fonts", so it ignores <keys>. Remove them, and set the props of <MapJr> instead.
```

## E3241

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E3241 https://map-jr.org/e/3241
```

`Development build`

```text
first view: an item of "controls" has no "key", so the first view leaves it out. Build each item with a function such as navigation() or custom().
```

## E42

`Warning` `Compat entry` `Development build only`

```text
Map: the option locale is not an object. Pass an object such as {"NavigationControl.ZoomIn": "Zoom avant"}.
```

## E242

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E242 https://map-jr.org/e/242 message=…
```

`Development build`

```text
The map could not copy data to its workers (<message>). Pass plain objects (toRaw() in Vue).
```

## E2242

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E2242 https://map-jr.org/e/2242 image=… width=… height=… newWidth=… newHeight=…
```

`Development build`

```text
updateImage("<image name>"): the image is <width>×<height>, but the new one is <newWidth>×<newHeight>. Pass an image of the same size, or call removeImage() and then addImage().
```

## E10042

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10042 https://map-jr.org/e/10042
```

`Development build`

```text
GeolocateControl: the code of the control could not be loaded. Check that the files of the library are served.
```

## E3243

`Error` `Server renderer`

```text
server render: the view needs more than the "maxTiles" of <maxTiles> tiles from the source "<source>". Pass a smaller "width", "height" or "pitch", a higher "zoom", or a larger "maxTiles" (0 sets no limit).
```

## E44

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E44 https://map-jr.org/e/44 mime=… err=…
```

`Development build`

```text
toBlob(): the browser could not encode the image as <mime>. <err>
```

## E1144

`Warning` `Main API` `Development build only`

```text
update(): this is the description object that the map already has, so a field that you changed in it has no effect. Write a new object for each change, for example map.update({...description, data: {...description.data, points}}), or call map.patch({...}).
```

## E3244

`Warning` `Main API` `Development build only`

```text
<field>: <why>
```

## E10044

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10044 https://map-jr.org/e/10044
```

`Development build`

```text
toBlob(): the map was removed before its image was taken.
```

## E20044

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E20044 https://map-jr.org/e/20044 type=…
```

`Development build`

```text
toBlob(): the browser could not encode the image as <type>.
```

## E45

`Warning` `Main API` `Development build only`

```text
style: the object is not a style, because it has no "version" and "layers", and it is not a pair {light, dark}. Give a style object, the URL of a style, or {light: style, dark: style}.
```

## E645

`Warning` `Main API` `Development build only`

```text
<layer>: "color-relief-color" is not an "interpolate" expression, so the layer draws nothing, as in MapLibre GL JS. Write ["interpolate", ["linear"], ["elevation"], elevation, color, ...].
```

```text
<layer>: "color-relief-color" is missing, so the layer draws nothing, as in MapLibre GL JS. Write ["interpolate", ["linear"], ["elevation"], elevation, color, ...].
```

## E1245

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E1245 https://map-jr.org/e/1245 pitch=… maxPitch=…
```

`Development build`

```text
setMinPitch(<p>): the pitch must be between 0 and the largest pitch, <maxPitch>. Pass a value in that range, or raise the largest pitch with setMaxPitch first.
```

## E2145

`Warning` `Compat entry` `Development build only`

```text
<member> has no effect: this library does not have that feature.
```

## E4345

`Error` `Main API`

The last argument is the listener. The call does not throw: the map fires an "error" event, and the call returns a function that does nothing.

`Production build`

```text
[map-jr-gl] E4345 https://map-jr.org/e/4345
```

`Development build`

```text
<method>(): the last argument is not a function.
```

```text
<method>(): the last argument is not the listener function, or the call has too many arguments. Write watchSource(sourceId, listener), watchSource(sourceId, options, listener) or watchSource(sourceId, at, options, listener).
```

```text
<method>(): the last argument is not the listener function, or the call has too many arguments. Write watchFeatures(listener), watchFeatures(options, listener) or watchFeatures(at, options, listener).
```

## E10045

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E10045 https://map-jr.org/e/10045 id=…
```

`Development build`

```text
addLayer: the custom layer "<id>" has no method render. Add render(gl, args).
```

## E10645

`Warning` `Main API` `Development build only`

```text
<layer>: "color-relief-color" has <stops> stops. The map uses the first 2048 and drops the others. Write at most 2048 stops.
```

## E46

`Warning` `Main API` `Development build only`

```text
style: the pair has no "<missing>", so the map uses "<used>" in both color schemes. Give both "light" and "dark".
```

## E1846

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E1846 https://map-jr.org/e/1846
```

`Development build`

```text
workerUrl: the parts of the worker (map-jr-gl-worker-*.js) have no URL, because neither workerUrl nor the module of the library is a URL of a folder. A map with a GeoJSON, contour, PMTiles or MLT source, with 3D terrain, with a globe or with a heatmap, hillshade or color-relief layer cannot draw it, and no map can answer a query of features. Set workerUrl to an http(s) URL of map-jr-gl-worker.js, with the parts in the same folder.
```

## E3046

`Warning` `Both entries`

The text of every label that the map places at one time must fit in one glyph atlas of 2048 × 2048 pixels. A glyph has the same size in the atlas at each "text-size". Text with many different characters, or a font with tall glyphs, can need more. The map then shows the labels that come first in the order of placement, and leaves out the labels after them, also their icons.

`Production build`

```text
[map-jr-gl] E3046 https://map-jr.org/e/3046
```

`Development build`

```text
The text of the labels in this view needs more glyphs than the glyph atlas holds (2048 × 2048 pixels), so some labels are not shown. Show fewer labels at this zoom, with "minzoom" or a "filter" on the symbol layers, or zoom in.
```

## E11846

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E11846 https://map-jr.org/e/11846 partName=… message=…
```

`Development build`

```text
The page could not load the part of the library for <partName> (<message>). Serve the chunks of the library from the same folder and version as its entry.
```

## E21846

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E21846 https://map-jr.org/e/21846 partName=…
```

`Development build`

```text
The worker could not load map-jr-gl-worker-<partName>.js, the part of the worker for <partName>: it has no URL. Set workerUrl to an http(s) URL of map-jr-gl-worker.js.
```

## E31846

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E31846 https://map-jr.org/e/31846 url=… partName=…
```

`Development build`

```text
The worker could not load <url>, the part of the worker for <partName>. Serve map-jr-gl-worker-<partName>.js from the same folder and version as map-jr-gl-worker.js.
```

## E1147

`Warning` `Main API` `Development build only`

```text
<target>: "<option>" is not an option of a fit, so it has no effect. For the fit of "bounds", write "fit<option>". "<option>" of the description applies to the map for good.
```

## E1647

`Warning` `Main API` `Development build only`

```text
<call>: "<option>" is not an option of an overlay, so it has no effect. Write "<option>". The options are <overlay options>.
```

```text
<call>: "<option>" is not an option of an overlay, so it has no effect. The options are <overlay options>.
```

## E2047

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E2047 https://map-jr.org/e/2047 source=… interval=…
```

`Development build`

```text
The contour source "<source>" has the interval <interval> in "thresholds", so it draws no lines at the zooms of that interval. Give intervals greater than 0.
```

## E12047

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E12047 https://map-jr.org/e/12047 source=… maxCrossings=…
```

`Development build`

```text
The contour source "<source>" has a tile whose lines cross the cells of its grid more than <MAX_CROSSINGS> times, so that tile has no lines. Check the "encoding" of the raster-dem source ("mapbox" or "terrarium") and the intervals of "thresholds".
```

## E21147

`Warning` `Main API` `Development build only`

```text
follow: "<option>" is not an option of follow, so it has no effect. "<option>" of the description applies to the map for good, so set it there.
```

## E648

Removed after 0.12.0.

`Warning` `Main API` `Development build only`

```text
<where>: "<property>" has no effect, because this library does not read it, while MapLibre GL JS does. Remove the property, or see docs/migrate/maplibre-differences.md.
```

## E1148

`Warning` `Main API` `Development build only`

```text
<call>: the description has both "view" and "initialView.bounds". "view" wins, so the map does not fit "initialView.bounds". Remove "view" to fit the bounds, or remove "bounds" from "initialView".
```

## E1448

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E1448 https://map-jr.org/e/1448 id=…
```

`Development build`

```text
The video source "<id>" could not load any of its "urls". Check the URLs, and that a server of another origin sends CORS headers.
```

## E1748

`Error` `Compat entry` `Development build only`

```text
<where>: <why> The map draws what it can, but MapLibre GL JS rejects the style. Correct it as the style specification requires.
```

```text
<where>: <why>. The map draws what it can, but MapLibre GL JS rejects the style. Correct it as the style specification requires.
```

## E2148

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E2148 https://map-jr.org/e/2148 op=…
```

`Development build`

```text
Unsupported expression "<op>"
```

## E12148

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E12148 https://map-jr.org/e/12148 op=…
```

`Development build`

```text
Unsupported filter "<op>"
```

## E20648

`Warning` `Main API` `Development build only`

```text
<source>: "volatile" has no effect, as in MapLibre GL JS, which does not read it. Remove the property.
```

## E22148

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E22148 https://map-jr.org/e/22148 message=…
```

`Development build`

```text
Workers are unavailable (<message>); running on the main thread. If the worker file is not next to the library, pass `workerUrl` or `createWorker`, or use the standalone build.
```

## E32148

`Warning` `Compat entry` `Development build only`

```text
<method>: the result was used without `await` and was not complete (<had> of <has> features). Tile data is in a worker. Change const features = map.<method>(...); to const features = await map.<method>(...); (this also works in MapLibre GL JS). See "Query features" in docs/migrate/maplibre-differences.md.
```

## E5350

`Warning` `Main API` `Development build only`

```text
data: the feature "<id>" of the live source "<source id>" has another "trail", but the map reads "trail" only when it gets a point for the first time. Send the new position without "trail": the map adds it to the line. To replace the line, remove the point with one update and add it again with the next.
```

## E1151

`Warning` `Main API` `Development build only`

```text
<MapJr>: the template ref has no method "<method>" until the map has loaded. Call it from @load or later, or use useMapInstance() in a component inside MapJr.
```

## E52

`Warning` `Compat entry` `Development build only`

```text
Map: the option glyphs was removed and has no effect; the map loads the glyph files of the style. Remove the option. To draw text with the fonts of the browser, remove "glyphs" from the style.
```

## E1452

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E1452 https://map-jr.org/e/1452 id=… width=… height=…
```

`Development build`

```text
The canvas source "<id>": the canvas is <width> × <height> pixels. Give it a width and a height above 0.
```

## E5352

`Warning` `Main API` `Development build only`

```text
<call>: "lngLat" names the source "<source id>", which "sources" does not have with the option "live", so the element is not shown. Write live: {glide: 1000} on that source, or give "lngLat" as [lng, lat].
```

## E11452

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E11452 https://map-jr.org/e/11452 id=… key=…
```

`Development build`

```text
The canvas source "<id>": the page has no <canvas> with the id "<key>". Give the id of a <canvas> of the page, or the element.
```

## E21452

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E21452 https://map-jr.org/e/21452 id=…
```

`Development build`

```text
The canvas source "<id>": "canvas" is not a <canvas> element. Give the id of a <canvas> of the page, or the element.
```

## E4753

`Warning` `Vue component`

`Production build`

```text
[map-jr-gl] E4753 https://map-jr.org/e/4753 ssrValue=…
```

`Development build`

```text
<MapJr>: the prop "ssr" is <ssrValue>, so the server renders no first view. Write ssr for the first view with its picture, ssr="controls" for the controls and the attribution only, or :ssr="{…}" for options.
```

## E14753

`Warning` `Server renderer`

```text
server render: "controlsOnly" is <wrongValue>, which cannot be used. The view is drawn with its picture. Pass true or false.
```

## E654

`Error` `Server renderer`

```text
The style has no list "layers". Give a style object with "version", "sources" and "layers", or its URL.
```

## E10654

`Warning` `Server renderer`

```text
server render: the source "<source>": "redFactor", "greenFactor", "blueFactor" and "baseShift" of the encoding "custom" must be finite numbers. The source is read with the encoding "mapbox". Write a number for each one, or leave it out for its default (1, 1, 1 and 0).
```

## E55

`Warning` `Main API` `Development build only`

```text
sprite: <sprite> is not a list of sprites. Write a list of {id, url}, for example [{id: 'pins', url: 'https://example.com/sprites/pins'}], and name an image of it in "icon-image" as "pins:name".
```

## E255

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E255 https://map-jr.org/e/255 id=…
```

`Development build`

```text
getSource("<id>").setUrl(url): "url" must be a string.
```

## E1855

`Warning` `Compat entry` `Development build only`

```text
<member> has no effect: the drag handlers here have no options. <todo>.
```

## E2555

`Warning` `Compat entry` `Development build only`

```text
<where>: <why> The map draws the layer, and MapLibre GL JS writes a warning too. Write the whole filter in expression syntax.
```

```text
<where>: <why>. The map draws the layer, and MapLibre GL JS writes a warning too. Write the whole filter in expression syntax.
```

## E10255

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E10255 https://map-jr.org/e/10255 id=…
```

`Development build`

```text
getSource("<id>").setTiles(tiles): "tiles" must be an array of URL strings.
```

## E57

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E57 https://map-jr.org/e/57 method=…
```

`Development build`

```text
<method>(): the description has no "style". <fix>
```

```text
createMap(): the description has no "style". Pass the URL of a style or a style object as "style".
```

```text
update(): the description has no "style". update() takes the complete description, not only the changed fields. Write map.patch({<field>: …}) to change only some fields.
```

```text
patch(): the description has no "style". Do not set "style" to undefined.
```

## E1057

`Error` `Main API` `Development build only`

```text
<where>: <reason> The map draws it, but MapLibre GL JS rejects the style. Write ["zoom"] only as the input of one ["step", ["zoom"], ...] or ["interpolate", ..., ["zoom"], ...] at the top of the expression (or as the result of a top-level "let", or as one argument of a top-level "coalesce"), and put the other parts in its outputs.
```

## E3557

`Error` `Server renderer`

```text
server render: "<option name>" is <given>, which is not a finite number. Pass <example>.
```

## E4357

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E4357 https://map-jr.org/e/4357 id=… source=…
```

`Development build`

```text
layers: the symbol layer "<id>" draws the source "<source>", which has the option "live", and its text is left out, because a live point draws text without collision only. Set "text-allow-overlap" and "text-ignore-placement" of the layer to true, or use a source without "live" for this layer.
```

## E14357

`Warning` `Main API` `Development build only`

```text
<layer>: "<property>" has no effect, because the layer draws a source with the option "live", whose icons are drawn without collision. Remove "<property>" from the layer, or use a source without "live" for this layer if its icons must avoid other symbols.
```

## E1258

`Warning` `Main API` `Development build only`

```text
<map-jr>: the attribute <attribute>="false" switches the option off all the same, because an attribute that is there takes effect, whatever its value. To keep the option on, remove <attribute>.
```

```text
<map-jr>: the attribute <attribute>="false" switches the option on all the same, because an attribute that is there takes effect, whatever its value. To switch it off, remove <attribute>.
```

## E2358

`Error` `Server renderer`

```text
firstViewOptions(): the description is missing or is not an object. Pass the description of the map, an object with a "style", for example firstViewOptions({style, initialView: {center: [0, 0], zoom: 2}}).
```

## E259

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E259 https://map-jr.org/e/259
```

`Development build`

```text
addControl(): the argument is not a control. Pass an object with onAdd and onRemove methods.
```

## E160

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E160 https://map-jr.org/e/160 control=…
```

`Development build`

```text
The control "<control name>" could not be loaded. Check that the files of the library are served.
```

## E1560

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E1560 https://map-jr.org/e/1560 label=… reason=…
```

`Development build`

```text
styles(): no picture for "<label>": <reason>.
```

## E11560

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E11560 https://map-jr.org/e/11560
```

`Development build`

```text
styles(): preview has "zoom" without "center", so the pictures show the view of the map. Give both "center" and "zoom", or neither.
```

## E21560

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E21560 https://map-jr.org/e/21560
```

`Development build`

```text
styles(): preview has "center" without "zoom", so the pictures show the view of the map. Give both "center" and "zoom", or neither.
```

## E2861

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E2861 https://map-jr.org/e/2861
```

`Development build`

```text
The code of this method of the map did not load. Check that the files of the library are served next to it, and call the method again.
```

## E3261

`Warning` `Compat entry`

`Production build`

```text
[map-jr-gl] E3261 https://map-jr.org/e/3261 bad=…
```

`Development build`

```text
setTransformCameraUpdate: the function <bad>. The map ignores that result. Return only finite numbers for center, zoom, bearing, pitch and roll.
```

## E4261

`Error` `Server renderer`

```text
renderToImage(): "quality" is <quality>. Pass a number from 0 to 100, for example quality: 75.
```

```text
renderToImage(): "quality" is <quality>. Pass a number from 0 to 100, for example quality: 75.
```

## E4361

`Warning` `Main API` `Development build only`

```text
sources: "live.trail.positions" of the source "<source id>" is <positions>, which is not a whole number of 0 or more. The map keeps the whole number of positions below it, and no line for a value below 1 or a value that is not a number. Write for example trail: {positions: 600}.
```

## E5361

`Warning` `Main API` `Development build only`

```text
<where>: "<operator>" is not an operator of an expression, so the map cannot read the value. Write "<operator>".
```

## E11561

Removed after 0.12.0.

`Warning` `Compat entry`

`Production build`

```text
[map-jr-gl] E11561 https://map-jr.org/e/11561
```

`Development build`

```text
setNow(): only now() and isTimeFrozen() follow the frozen time. The animations of the map do not freeze. See "What is different" in docs/migrate/maplibre-differences.md.
```

## E14361

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E14361 https://map-jr.org/e/14361 source=… trail=…
```

`Development build`

```text
sources: "live.trail.positions" of the source "<source>" is <trail>, and a trail keeps at most 10000 positions, so it keeps 10000. Write a number up to 10000, or put the older positions in a source without "live".
```

## E24361

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E24361 https://map-jr.org/e/24361 id=… source=…
```

`Development build`

```text
layers: the layer "<id>" has "line-gradient", which a trail of the live source "<source>" does not draw, so the line has its "line-color". Use "line-color", or a source without "live" for a line with a gradient.
```

## E63

`Error` `Both entries`

The map reads the style from the URL that the option `style` (or `setStyle()`) gives, and the server answered with a status that is not 2xx. The error has the fields `status` and `url`. A request that gets no answer at all (for example a timeout, which is E415) has another code.

`Production build`

```text
[map-jr-gl] E63 https://map-jr.org/e/63 style=… status=…
```

`Development build`

```text
Style <style>: HTTP <status>
```

## E463

`Warning` `Compat entry` `Development build only`

```text
new Map(): the option projection has no effect, as in MapLibre GL JS 6.17. Put "projection": {"type": "globe"} into the style, or call map.setProjection({type: "globe"}) after the style has loaded.
```

## E1163

`Error` `Both entries`

The request for the resource failed. When a file of `glyphs` gives HTTP 404, the server often does not have the font that the message names. A layer with no `text-font` asks for "Open Sans Regular" and "Arial Unicode MS Regular", which many servers do not have: set `text-font` to a font that the other layers of the style use.

`Production build`

```text
[map-jr-gl] E1163 https://map-jr.org/e/1163 what=… url=… reason=…
```

`Development build`

```text
the request for the <resource> <url>... failed: <reason>
```

```text
the request for the <resource> <url> failed: <reason>
```

## E2763

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E2763 https://map-jr.org/e/2763
```

`Development build`

```text
Popup.setHTML(): this page requires Trusted Types, and the HTML is a string. Pass a TrustedHTML from a policy of the page, or call setTrustedTypesPolicy() of @map-jr/map-jr-gl/maplibre-compat with that policy first.
```

## E4263

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E4263 https://map-jr.org/e/4263 id=… bad=…
```

`Development build`

```text
updateData("<id>"): the added feature <bad> has no id, so nothing was changed. Give each added feature an "id", or the property that the promoteId of the source names.
```

## E4363

`Warning` `Main API` `Development build only`

```text
sources: "extrapolate" of the option "live" of the source "<source id>" is <extrapolate>, which is not a number of milliseconds above 0, so its points stop at each position. Write for example live: {glide: 1000, extrapolate: 3000}.
```

## E10063

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10063 https://map-jr.org/e/10063 source=…
```

`Development build`

```text
The source "<source name>" has no "tiles" and no "url". Give it one of them.
```

## E12763

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E12763 https://map-jr.org/e/12763
```

`Development build`

```text
The Trusted Types policy of the page (setTrustedTypesPolicy) refused the attribution, so the map shows none. Let the createHTML of the policy accept the HTML of the attribution of the sources.
```

## E14363

`Warning` `Main API` `Development build only`

```text
data: a feature of the live source "<source id>" has a number in "<property>" but not in "heading", so its point stops at each position. Give "speed" in meters per second and "heading" in degrees clockwise from north, or neither.
```

```text
data: a feature of the live source "<source id>" has a number in "<property>" but not in "speed", so its point stops at each position. Give "speed" in meters per second and "heading" in degrees clockwise from north, or neither.
```

## E464

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E464 https://map-jr.org/e/464 image=…
```

`Development build`

```text
addImage("<image name>"): images that draw themselves with WebGL (renderWithWebGL) are not supported. Pass pixels, a canvas, an image or SVG text.
```

## E764

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E764 https://map-jr.org/e/764
```

`Development build`

```text
the style: the code for metadata["map-jr:images"] did not load, so the map has no images of the style. Serve the files of the library together.
```

## E3064

`Warning` `Both entries` `Development build only`

```text
<call>: tileWorkers: <written> is not a positive integer, so the map uses the default number of tile workers. Write a whole number from 1 up, for example tileWorkers: 2, or leave it out.
```

## E4264

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E4264 https://map-jr.org/e/4264 lng=… lat=…
```

`Development build`

```text
new LngLat(<lng>, <lat>): the longitude and the latitude must be numbers. Pass two finite numbers.
```

## E14264

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E14264 https://map-jr.org/e/14264 lng=… lat=…
```

`Development build`

```text
new LngLat(<lng>, <lat>): the latitude must be between -90 and 90. Pass a latitude in that range.
```

## E24264

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E24264 https://map-jr.org/e/24264
```

`Development build`

```text
LngLat.convert(): the argument must be a LngLat, an object {lng, lat} or {lon, lat}, or an array [lng, lat]. Pass one of these.
```

## E65

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E65 https://map-jr.org/e/65 container=…
```

`Development build`

```text
createMap(): the container is <container>. In a framework, make the map after the element is mounted.
```

## E1465

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E1465 https://map-jr.org/e/1465
```

`Development build`

```text
createTileMesh(): the granularity is too large for 16-bit indices. Pass a smaller granularity, or "32bit".
```

## E2265

`Warning` `Both entries` `Development build only`

```text
<call>: <faces> is not an object of font faces, so the map loads no font from it. Write an object by "text-font" name, such as {"Open Sans": "https://example.com/open-sans.woff2"}, or {"Open Sans": [{"url": "https://example.com/open-sans-latin.woff2", "unicode-range": ["U+0000-00FF"]}]}.
```

## E10065

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E10065 https://map-jr.org/e/10065 container=…
```

`Development build`

```text
createMap(): no element with the id "<container>".
```

## E566

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E566 https://map-jr.org/e/566 id=…
```

`Development build`

```text
getSource("<id>").setClusterOptions(options): "options" must be an object with cluster, clusterMaxZoom or clusterRadius.
```

## E267

`Error` `Main API` `Development build only`

```text
plugins: a plugin was added after the map was made, and this map was not made for plugins, so the plugin is not added. Put a plugin into the first description, or make the map again.
```

## E2867

`Warning` `Main API` `Development build only`

```text
styles(): "<key>" is not an option of styles(), so it has no effect. To give an entry a light and a dark form, write "colorSchemes: true" on the entry, for example {label: "Elevation", style, colorSchemes: true}.
```

```text
styles(): "<key>" is not an option of an entry, so it has no effect. To give an entry a light and a dark form, write "colorSchemes: true" on the entry, for example {label: "Elevation", style, colorSchemes: true}.
```

## E2967

`Warning` `Main API` `Development build only`

```text
sources.<source id>.geometrySeed: <written> is not true, false or the name of a property, so the features of the source get no seed. Write "geometrySeed": true for the property "$seed", or the name of a property, such as "geometrySeed": "tone".
```

## E10267

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10267 https://map-jr.org/e/10267
```

`Development build`

```text
plugin(): the argument is not a plugin. Pass an object with onAdd and onRemove methods, or a function that receives the map, as plugin(map => { … return () => { … }; }).
```

## E12967

`Warning` `Main API` `Development build only`

```text
<where>: ["get", "<property>"] has no value here. "<property>" is the seed that "geometrySeed" of the source gives each polygon, line and point, and a filter or a layout property of a layer other than "symbol" does not read it. Move the expression to a paint property, or to a layout property of a "symbol" layer.
```

## E22967

`Warning` `Main API` `Development build only`

```text
sources.<source id>.geometrySeed: the source has the type "<source type>", and only a source of the type "vector" gives its polygons, lines and points a seed, so the option has no effect. Remove it.
```

## E3668

`Error` `Server renderer`

```text
server render: "precision" is <precision>. Pass a step in pixels from 0.01 to 10, for example precision: 0.5.
```

```text
server render: "precision" is <precision>. Pass a step in pixels from 0.01 to 10, for example precision: 0.5.
```

## E4068

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E4068 https://map-jr.org/e/4068 image=… width=… height=… max=…
```

`Development build`

```text
The image "<image name>" needs <w> x <h> pixels, more than <MAX_IMAGE_PIXELS>. Give it a smaller width and height, or a smaller file.
```

## E14068

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E14068 https://map-jr.org/e/14068 length=… maxAttribution=…
```

`Development build`

```text
An attribution of <length> characters is left out, because it is longer than <MAX_ATTRIBUTION>. Give the source a shorter "attribution".
```

## E269

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E269 https://map-jr.org/e/269 pos=…
```

`Development build`

```text
addControl(): "<pos>" is not a position. Write "top-left", "top-right", "bottom-left" or "bottom-right".
```

## E469

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E469 https://map-jr.org/e/469 id=…
```

`Development build`

```text
addLayer: the layer "<id>" has a source object, and the style has a source with the id "<id>" already. Remove that source first, or pass source: "<id>".
```

## E569

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E569 https://map-jr.org/e/569 method=…
```

`Development build`

```text
hillshade-method: <hillshade method> is not a method, and the layer uses "standard". Write "standard", "basic", "combined", "igor" or "multidirectional".
```

## E4069

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E4069 https://map-jr.org/e/4069 source=… tileSize=… minTileSize=…
```

`Development build`

```text
The source "<source name>": a "tileSize" of <tileSize> counts as <MIN_TILE_SIZE>. Give the size in pixels of the tiles of the source, for example 256 or 512.
```

## E10569

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E10569 https://map-jr.org/e/10569 lights=… maxLights=…
```

`Development build`

```text
hillshade: a layer has <n> lights, and the layer draws the first <LIGHTS>. Give lists of at most <LIGHTS> values.
```

## E70

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E70 https://map-jr.org/e/70 id=…
```

`Development build`

```text
addLayer: the style has a layer with the id "<id>" already. Remove that layer first, or use another id.
```

## E1670

`Error` `Server renderer`

```text
server render: "<option name>" is <size>. Pass the <option name> in CSS pixels as a number greater than 0, for example <option name>: 800.
```

```text
server render: "<option name>" is <size>. Pass the <option name> in CSS pixels as a number greater than 0, for example <option name>: 500.
```

```text
server render: "<option name>" is <size>. Pass the <option name> in CSS pixels as a number greater than 0, for example <option name>: 800.
```

```text
server render: "<option name>" is <size>. Pass the <option name> in CSS pixels as a number greater than 0, for example <option name>: 500.
```

## E1870

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E1870 https://map-jr.org/e/1870 property=… id=…
```

`Development build`

```text
animations: "<property>" of the layer "<id>" is not a number or a color, and it is not animated. Animate a number or a color.
```

## E4070

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E4070 https://map-jr.org/e/4070 layer=… reason=…
```

`Development build`

```text
The layer "<layer>" is left out: <reason>. Correct its paint, layout or filter values.
```

## E10070

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E10070 https://map-jr.org/e/10070 id=… source=…
```

`Development build`

```text
addLayer: the layer "<id>" names the source "<source>", which the style does not have. Add the source first.
```

## E11870

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E11870 https://map-jr.org/e/11870 property=… id=…
```

`Development build`

```text
animations: "<property>" of the layer "<id>" has a value for each feature, and only a value for the whole layer is animated. Use a value without "get" and "feature-state".
```

## E14070

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E14070 https://map-jr.org/e/14070 source=…
```

`Development build`

```text
The source "<source name>" has no list of tile URLs in "tiles". Give "tiles" as a list of URLs, in the style or in its TileJSON.
```

## E20070

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E20070 https://map-jr.org/e/20070 id=…
```

`Development build`

```text
addSource: the style has a source with the id "<id>" already. Remove that source first, or use another id.
```

## E21870

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E21870 https://map-jr.org/e/21870 source=… geometryType=…
```

`Development build`

```text
data: the source "<source>" has the option "live", which draws Point features only, and a <geometryType> is left out. Put lines and polygons in a source without "live".
```

## E24070

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E24070 https://map-jr.org/e/24070 font=…
```

`Development build`

```text
font-faces: the face of "<font name>" has a "url" that is not a URL or a "unicode-range" that is not a list, and it is left out. Correct that face.
```

## E31870

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E31870 https://map-jr.org/e/31870 source=…
```

`Development build`

```text
data: a feature of the source "<source>" has no "id", and the option "live" needs one to move the point. Give each feature an "id" at the top level of the feature.
```

## E34070

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E34070 https://map-jr.org/e/34070 index=…
```

`Development build`

```text
The entry at index <index> of "sprite" has no "url", and it is left out. Give each entry an "id" and a "url".
```

## E41870

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E41870 https://map-jr.org/e/41870 source=…
```

`Development build`

```text
data: the source "<source>" has the option "live", which takes GeoJSON objects and not a URL. Load the GeoJSON with fetch() and pass the object.
```

## E51870

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E51870 https://map-jr.org/e/51870 id=… type=… source=…
```

`Development build`

```text
layers: the layer "<id>" is of the type "<type>", and the source "<source>" has the option "live", which only "circle" and "symbol" layers draw, and "line" layers when the source has "live.trail". Use a circle or symbol layer, give the source "trail", or use a source without "live" for this layer.
```

## E4071

`Warning` `Module for Nuxt`

The registry of `<MapJrImage>` in this server process is full (1000 new images), or the options of an image are larger than 100 000 characters of JSON or have more than 4 pixel ratios. The image is not registered: the route answers 404 for it, and the browser draws the map instead. Props that depend on the request make a new image for each request.

`Production build`

```text
[map-jr-gl] E4071 https://map-jr.org/e/4071
```

`Development build`

```text
<MapJrImage>: the server does not register this image, because the registry has 1000 new images in this process, or the options have more than 100 000 characters of JSON or more than 4 pixelRatios. The browser draws the map instead. Do not make the props depend on the request.
```

## E4171

`Warning` `Main API` `Development build only`

```text
<call>: "projection" is the string "<projection>", so the map does not read it and draws the projection of the style. Write {type: '<projection>'}.
```

## E2272

`Warning` `Compat entry` `Development build only`

```text
new Map(): "<member>" is not an option of the map, so it has no effect. Did you mean "<near>"? Check the spelling against the options of MapLibre GL JS, or remove "<member>".
```

## E4272

`Warning` `Both entries`

A property of a GeoJSON feature is an object whose own "toString" and "valueOf" are not functions (for example {"toString": 1, "valueOf": 1}), and "text-field" or "icon-image" reads it with a token, or "icon-image" reads it with an expression. Such a value cannot become text. It gives no text, and the other features of the source are drawn.

`Production build`

```text
[map-jr-gl] E4272 https://map-jr.org/e/4272 where=…
```

`Development build`

```text
<where>: a feature has a value that cannot become text, so it gives no text there. Give the property a string or a number.
```

## E4073

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E4073 https://map-jr.org/e/4073 what=… url=…
```

`Development build`

```text
the <what> <url> is not JSON. Check that the URL gives the <what> and not a page of HTML or an error.
```

## E4873

`Warning` `Compat entry` `Development build only`

```text
on("<type>", layerId, listener): the listener is never called, because the map sends only click, dblclick, contextmenu, mousedown, mouseup, mousemove, mouseenter, mouseleave, touchstart and touchend to a layer. Use on("<type>", listener) and read queryRenderedFeatures(e.point, {layers}) in it.
```

## E14073

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E14073 https://map-jr.org/e/14073 url=… megabytes=…
```

`Development build`

```text
The picture <url> in an SVG image is larger than <megabytes> MB, so it is left out. Give a smaller picture.
```

## E24073

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E24073 https://map-jr.org/e/24073 image=…
```

`Development build`

```text
addImage("<image name>"): the image comes from another origin without CORS, so its pixels cannot be read. Load it with crossOrigin = "anonymous" from a server that sends Access-Control-Allow-Origin, or pass its URL to addImage().
```

## E4875

`Warning` `Main API` `Development build only`

```text
interactiveLayers: the draggable entry names the layer "<layer id>", which the style does not have, so nothing can be dragged there. Write {layer: "id", draggable: true} with the id of a layer of the style or of "layers".
```

## E14875

`Warning` `Main API` `Development build only`

```text
interactiveLayers: the layer "<layer id>" of the draggable entry draws the source "<source id>", which is not a GeoJSON source, so a press on its features pans the map. Only the features of a GeoJSON source can be dragged: draw them from a GeoJSON source, or remove "draggable".
```

## E24875

`Warning` `Main API` `Development build only`

```text
interactiveLayers: the entry of the layer "<layer id>" is draggable, but the description has no "onFeatureDrag", so a press on its features pans the map. Add onFeatureDrag and write the new position into "data" there.
```

## E34875

`Warning` `Main API` `Development build only`

```text
onFeatureDrag: a feature of the layer "<layer id>" has no id, and the source "<source id>" has more than one feature, so the drag cannot say which feature moves. Give the features ids, or set "promoteId" of the source to a property that has one.
```

## E277

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E277 https://map-jr.org/e/277 url=… megabytes=…
```

`Development build`

```text
PMTiles <url>: the server ignores Range requests, so each tile would download the whole file (<file size> MB). Serve the file from a server that supports Range requests.
```

## E278

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E278 https://map-jr.org/e/278 type=…
```

`Development build`

```text
on("<type>"): the listener after the layer id is not a function.
```

## E10278

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10278 https://map-jr.org/e/10278 type=…
```

`Development build`

```text
on("<type>"): the second argument is neither a layer id, an array of layer ids nor a listener.
```

## E4079

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E4079 https://map-jr.org/e/4079 url=… what=…
```

`Development build`

```text
PMTiles <url>: the <what> is larger than 64 MB, the most that the reader takes of one part of an archive. Check the archive, for example with "pmtiles verify".
```

## E14079

`Error` `Server renderer`

```text
server render: the decoded images of the render would hold more than <PIXEL_BUDGET> pixels (256 MB of RGBA), so the image of <n> pixels is not decoded. Use tiles of 512 pixels or fewer, or a smaller view.
```

## E3280

`Warning` `Main API`

`Production build`

```text
[map-jr-gl] E3280 https://map-jr.org/e/3280
```

`Development build`

```text
controls: an item has no "key", so the map leaves it out. Build each item with a function such as navigation() or custom().
```

## E4280

`Warning` `Both entries`

A GeoJSON geometry has null or text where a ring, a line or a position belongs, for example {"type": "Polygon", "coordinates": [null]}. The whole feature is left out and the other features of the source are drawn. MapLibre GL JS fails the whole source for null and draws the other features for text.

`Production build`

```text
[map-jr-gl] E4280 https://map-jr.org/e/4280
```

`Development build`

```text
GeoJSON: a feature has a geometry with a part that is not an array (for example null or text where a ring, a line or a position belongs), so the whole feature is left out. Write each ring, line and position as an array.
```

## E1582

`Warning` `Server renderer`

```text
renderToImage(): "inlineImages" has no effect, because the image always embeds raster tiles and icons. Remove "inlineImages".
```

## E4282

`Warning` `Server renderer`

```text
server render: the data of the GeoJSON source "<source>" could not be read, so the source draws nothing. Check its "data". The error: <reason>
```

## E583

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E583 https://map-jr.org/e/583 options=… message=…
```

`Development build`

```text
number-format: Intl.NumberFormat does not accept the options <options> (<message>). The expression gives the number as plain text. Pass a BCP 47 locale, an ISO 4217 currency and a unit that Intl.NumberFormat supports.
```

## E1683

`Warning` `Main API` `Development build only`

```text
<where>: this is a <group> property. The map reads it here all the same, but MapLibre GL JS rejects the style. Move it to "<group>".
```

## E4283

`Warning` `Both entries`

A GeoJSON position has a coordinate that is not a finite number, for example [0, Infinity] or [NaN, 1]. The feature is left out and the other features of the source are drawn. MapLibre GL JS does not fail the source and has no warning.

`Production build`

```text
[map-jr-gl] E4283 https://map-jr.org/e/4283
```

`Development build`

```text
GeoJSON: a feature has a position that is not an array of two finite numbers, so the whole feature is left out. Write each position as [longitude, latitude].
```

## E11683

`Error` `Compat entry` `Development build only`

```text
<where>: unknown property "<property>". The map reads it here all the same, but it is a <group> property, and MapLibre GL JS rejects the style. Move it to "<group>".
```

## E484

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E484 https://map-jr.org/e/484 type=…
```

`Development build`

```text
once("<type>"): the map was removed.
```

## E3184

`Warning` `Server renderer`

The server render reads `viewPadding`, `renderWorldCopies`, `maxBounds` and `centerElevation` (the fields `padding`, `renderWorldCopies`, `maxBounds` and `centerElevation` of the description, which `firstViewOptions` and `renderElement` pass) only when they have the type and the range that the message names. A height of the center outside -11000 to 100000 meters can make the render draw so much of the ground that the process runs out of memory. The render goes on without the option, and the message is shown once for each option while the process runs.

```text
server render: <option> is <wrongValue>, which cannot be used. The view is drawn without it. Pass <expected>.
```

## E685

`Warning` `Main API` `Development build only`

```text
locale: <problem>. Pass an object of strings by the keys of MapLibre GL JS, such as {"NavigationControl.ZoomIn": "Zoom avant"}.
```

## E985

`Error` `Server renderer`

```text
tileZoomOffset: <tileZoomOffset> is not a whole number. Write for example tileZoomOffset: 2 (tiles 2 zooms lower) or -1 (tiles 1 zoom higher), or leave it out for 0.
```

## E387

`Warning` `Compat entry` `Development build only`

```text
new Map(): canvasContextAttributes.preserveDrawingBuffer has no effect. Read the canvas with map.toBlob(), and remove the option.
```

## E487

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E487 https://map-jr.org/e/487 id=… type=…
```

`Development build`

```text
data: the source "<id>" has the type "<type>", and only a GeoJSON source takes data. Use another key in "data", or another id for the source.
```

## E10387

`Warning` `Both entries` `Development build only`

```text
Vite's dependency cache does not contain the worker file. Add optimizeDeps: {exclude: ['@map-jr/map-jr-gl', 'maplibre-gl']} to vite.config and restart the dev server.
```

## E14587

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E14587 https://map-jr.org/e/14587 source=…
```

`Development build`

```text
data: a feature of the source "<source>" has "trail", which a source reads only with "live.trail". Give the source live: {trail: {positions: …}}, or leave out "trail".
```

## E24587

`Warning` `Main API`

`Production build`

```text
[map-jr-gl] E24587 https://map-jr.org/e/24587 id=… source=…
```

`Development build`

```text
data: the feature "<id>" of the source "<source>" has a "trail" that is not a list of positions [lng, lat], so its trail starts empty. Write for example trail: [[-74.01, 40.70], [-74.0, 40.71]].
```

## E5388

`Warning` `Main API` `Development build only`

```text
layers: the layer "<layer>" has the type "custom", which "layers" does not take, so the map does not draw it. Add it in "plugins": plugins: [plugin(map => { map.addLayer(layer); return () => map.removeLayer(layer.id); })], with plugin() of @map-jr/map-jr-gl/maplibre-compat.
```

## E1189

`Warning` `Main API` `Development build only`

```text
sources: the GeoJSON source "<source id>" has no "data", and "data" of the description has no key "<source id>", so the source has no features. Give the source its own "data", or write the features as "data: {<source id>: geojson}".
```

## E3689

`Warning` `Server renderer`

A glyph file of the style failed: a request that failed or was refused, a limit of the render, or a file that is no glyph file or has an advance above 255. The render goes on, and the labels of its characters have estimated widths. The message is shown once for each host, for the first 100 hosts of the process, so that a server whose `allowHosts` leaves out the host of the glyph files does not warn at each render.

```text
server render: the glyph file <url> was not loaded, so its labels have estimated widths. Check "glyphs" and "allowHosts". The error: <reason>
```

## E13689

`Error` `Server renderer`

A glyph file of the style is larger than 1 MB after decompression, or its `Content-Length` header is larger, so the server stops reading it. When "maxBytes" is smaller than 1 MB, a larger file gives E60025 instead. The render does not reject: the warning E3689 gives this text as its reason, and the labels of the file have estimated widths.

```text
server render: the glyph file <first> is larger than <limit> bytes, the most that the render reads of a glyph file.
```

## E90

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E90 https://map-jr.org/e/90 key=…
```

`Development build`

```text
<key> has no effect.
```

## E590

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E590 https://map-jr.org/e/590 source=…
```

`Development build`

```text
The source "<source name>": "redFactor", "greenFactor", "blueFactor" and "baseShift" of the encoding "custom" must be finite numbers. The source is read with the encoding "mapbox". Write a number for each one, or leave it out for its default (1, 1, 1 and 0).
```

## E1190

`Warning` `Main API` `Development build only`

```text
update(): "view" is a view that the map reported earlier, so the map does not move. The map takes it for the late answer of a slow application when it is the object that the map reported, when the map moves, or when the application gives views back as deep copies (structuredClone, JSON). To return to a stored view, pass a shallow copy ({...view}) of what onViewChange gave while the map does not move, or call moveTo(view).
```

## E10090

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E10090 https://map-jr.org/e/10090 control=… option=… instead=…
```

`Development build`

```text
<control>: the option <option> has no effect.<instead>
```

## E5191

Removed after 0.16.0.

`Warning` `Main API` `Development build only`

```text
light: "<property>" has no effect: the map does not draw a separate ambient light yet (#5191). Remove the property.
```

## E1692

`Warning` `Main API` `Development build only`

```text
<layer>: "symbol-avoid-edges" has no effect, as in MapLibre GL JS, which does not read it. Remove the property.
```

## E3192

`Warning` `Both entries`

The SVG has no small equivalent of `circle-blur` that every viewer draws the same way, so it leaves the blur out.

`Production build`

```text
[map-jr-gl] E3192 https://map-jr.org/e/3192 id=…
```

`Development build`

```text
server render: the layer "<id>" has circle-blur, which the SVG does not draw, so its circles have hard edges. The map draws the blur in the browser. To draw the same in both, leave out circle-blur.
```

## E3392

`Error` `Module for Nuxt`

Server code imports `#map-jr-gl/rasteriser`, and the build of Takumi for the Nitro preset is not installed. A preset for an edge runtime needs `@takumi-rs/wasm`, and any other preset, `nuxt dev` and the prerendering of routes need `@takumi-rs/core`. Install the package that the message names, version 2.20 or later.

`Production build`

```text
[map-jr-gl] E3392 https://map-jr.org/e/3392 preset=… takumiPackage=…
```

`Development build`

```text
#map-jr-gl/rasteriser: the Nitro preset "<preset>" needs the package <takumiPackage>, and it is not installed. Install it: npm install <takumiPackage>
```

## E5392

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E5392 https://map-jr.org/e/5392
```

`Development build`

```text
getContext(): the map draws in a worker, so its canvas has no context for this page. Pass renderer: 'main' to the map.
```

## E893

`Warning` `Both entries` `Development build only`

```text
maxPitch <p>: the pitch stops at <MAX_PITCH>. Pass <MAX_PITCH> or less.
```

## E1593

`Warning` `Compat entry`

`Production build`

```text
[map-jr-gl] E1593 https://map-jr.org/e/1593 type=…
```

`Development build`

```text
Skipping unsupported layer types: <type>
```

## E3393

`Warning` `Module for Nuxt`

The storage mount of the cache of the module for Nuxt failed, for example because its server cannot be reached. The server render goes on without the cache for a minute and then tries the store again. The warning is written once for each process of the server.

`Production build`

```text
[map-jr-gl] E3393 https://map-jr.org/e/3393 base=… cause=…
```

`Development build`

```text
nuxt.config: the storage "<base>" of the option "cache" failed, so the server render of <MapJr ssr> does not use the cache for a minute: <cause>. Check the mount "<base>" of nitro.storage.
```

## E5193

`Warning` `Main API` `Development build only`

```text
<layer>: "heatmap-geometry-mode" has no effect: the map draws each vertex as a point (#5193). Remove the property.
```

## E13393

`Warning` `Module for Nuxt`

The option `cache` of the module, or one of its keys, has a value that the module does not take, and the module does not cache. `cache` is `true` or an object with the keys that the message lists.

`Production build`

```text
[map-jr-gl] E13393 https://map-jr.org/e/13393 option=… setting=…
```

`Development build`

```text
nuxt.config: the option "<option>" of the module @map-jr/map-jr-gl/nuxt is <setting>, so the module does not cache. Write cache: true, or an object with maxAge (seconds, more than 0), swr (true or false), base (the name of a storage mount) and tiles (true or false).
```

## E294

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E294 https://map-jr.org/e/294 source=… id=…
```

`Development build`

```text
setFeatureState(): the source "<source>" is not GeoJSON, and the id "<id>" is a string. Feature state on a vector source needs the numeric id of the feature in the tile, or "promoteId" on the source.
```

## E494

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E494 https://map-jr.org/e/494 font=… url=… reason=…
```

`Development build`

```text
fonts: the font "<font>" did not load from <src> (<m>). The labels use the next font of their "text-font".
```

## E3194

`Warning` `Server renderer`

```text
server render: the server render draws a fill-extrusion layer as its flat footprint, without walls and a roof, and the map draws them in the browser. This warning is written once. Give the layer a "fill-extrusion-height" of 0 or hide it to write no warning.
```

## E4694

`Warning` `Both entries`

A raised line is drawn on the screen in the place of its points in the air, and not into a picture of its own layer, which line-layer-opacity and line-layer-blend need.

`Production build`

```text
[map-jr-gl] E4694 https://map-jr.org/e/4694 id=… source=…
```

`Development build`

```text
layers: the layer "<id>" has "line-layer-opacity" or "line-layer-blend", which a line of the source "<source>" with "heightMode" does not draw. Use "line-opacity", or a source without "heightMode" for this layer.
```

## E5994

`Warning` `Compat entry` `Development build only`

```text
removeImage("<image name>"): the icon of the sprite stays on the map. To hide it, call addImage("<image name>", {width: 1, height: 1, data: new Uint8Array(4)}).
```

## E10494

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10494 https://map-jr.org/e/10494 font=…
```

`Development build`

```text
The labels use the next font of their "text-font" instead of "<font>".
```

## E13394

`Warning` `Module for Nuxt`

The option `preload` of the module has a value other than `true` or `false`, and the module does not write preload links.

`Production build`

```text
[map-jr-gl] E13394 https://map-jr.org/e/13394 preload=…
```

`Development build`

```text
nuxt.config: the option "preload" of the module @map-jr/map-jr-gl/nuxt is <preload>, so the module does not write preload links. Write preload: true or preload: false.
```

## E395

`Warning` `Server renderer`

```text
server render: "pitch" is <pitch>, which is not a number. The view is drawn with a pitch of 0. Pass a number in degrees, for example pitch: 45.
```

## E495

`Error` `Main API`

`Production build`

```text
[map-jr-gl] E495 https://map-jr.org/e/495
```

`Development build`

```text
the style: the code for the images in metadata["map-jr:images"] did not load, and the map draws the style without them. Check that the files of the library are served next to it.
```

## E1195

`Warning` `Main API` `Development build only`

```text
controls: two custom() controls have the key "<control>", so the map adds only the first. Give each custom() control its own "key".
```

```text
controls: <control>() is in the list twice with the same options, so the map adds it once. Remove the second <control>().
```

## E1695

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E1695 https://map-jr.org/e/1695 source=…
```

`Development build`

```text
The source "<source name>": "emptyResponse": "missing" has no effect, and an empty tile draws nothing, as in MapLibre GL JS. Remove "emptyResponse".
```

## E3395

`Error` `Module for Nuxt` `Development build only`

A `<MapJrImage>` has no `alt`. The image is shown, and a screen reader has no text for it. Write what the map shows.

```text
<MapJrImage>: the image has no "alt". Write what the map shows, for example alt="Map of the old town of Bern", so that a screen reader can read it.
```

## E4295

`Warning` `Both entries`

"upcase" or "downcase" gets an object or an array, for example from ["get", "o"] where the property "o" is an object. Only a string has an upper or a lower case, and MapLibre GL JS also reports an error for it, so the expression gives no text.

`Production build`

```text
[map-jr-gl] E4295 https://map-jr.org/e/4295 where=…
```

`Development build`

```text
<where>: the value is an object or an array, not a string, so it gives no text. Give it a string.
```

## E5995

`Error` `Compat entry`

`Production build`

```text
[map-jr-gl] E5995 https://map-jr.org/e/5995 image=…
```

`Development build`

```text
updateImage("<image name>"): an icon of the sprite cannot be updated. To replace it, call addImage("<image name>", image) with the options that you need, such as pixelRatio.
```

## E10495

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E10495 https://map-jr.org/e/10495 styleImages=…
```

`Development build`

```text
the style: metadata["map-jr:images"] is not an object of images by name, and the map uses none of them. Write {"name": "<svg ...>"}.
```

## E13395

`Error` `Module for Nuxt` `Development build only`

A server render of `<MapJrImage>` without the module for Nuxt, which keeps the registry of the images: the `<img>` points at a route that the server does not have.

```text
<MapJrImage>: the server render has no registry of images, so the image has no route and no attribution. Add the module to nuxt.config.ts: modules: ['@map-jr/map-jr-gl/nuxt'].
```

## E20495

`Error` `Both entries`

`Production build`

```text
[map-jr-gl] E20495 https://map-jr.org/e/20495 image=… styleImages=… why=…
```

`Development build`

```text
the style: the image "<image name>" of metadata["map-jr:images"] is left out, because the style has more than <MAX_STYLE_IMAGES> images. Give an SVG document without references to other files, or the URL of an image.
```

## E23395

`Error` `Module for Nuxt`

The server renders the SVG of a `<MapJrImage>` once to find the credits of its sources, and that render failed, for example because the style did not load. The page shows the image without the credits, and the next server render of the page tries again. The cause says what failed.

`Production build`

```text
[map-jr-gl] E23395 https://map-jr.org/e/23395 message=…
```

`Development build`

```text
<MapJrImage>: the server render of the attribution failed, so the page shows the image without it. The cause: <cause>
```

## E3396

`Warning` `Module for Nuxt`

An entry of `image.fonts` of the module for Nuxt is neither the name of a font family nor an object `{name, src}`, or `image.fonts` is not a list. The module ignores it.

`Production build`

```text
[map-jr-gl] E3396 https://map-jr.org/e/3396 option=…
```

`Development build`

```text
nuxt.config: mapJr.image.fonts[<i>] is not a font, so the module ignores it. Write a list of the names of font families that @nuxt/fonts finds, such as ["Noto Sans"], or of objects with the file of a text-font name, such as {name: "Noto Sans Bold", src: "./fonts/noto-sans-700.woff2"}.
```

```text
nuxt.config: mapJr.image.fonts is not a font, so the module ignores it. Write a list of the names of font families that @nuxt/fonts finds, such as ["Noto Sans"], or of objects with the file of a text-font name, such as {name: "Noto Sans Bold", src: "./fonts/noto-sans-700.woff2"}.
```

## E13396

`Warning` `Module for Nuxt`

`image.fonts` of the module for Nuxt names a font family, and the application does not have the module @nuxt/fonts, which finds the files of a family. Add `@nuxt/fonts` to `modules`, or give each font as an object with its file or URL.

`Production build`

```text
[map-jr-gl] E13396 https://map-jr.org/e/13396 names=…
```

`Development build`

```text
nuxt.config: mapJr.image.fonts names the families <names>, and the module @nuxt/fonts is not in "modules", so the images of <MapJrImage> draw their labels in the fallback font. Add "@nuxt/fonts" to "modules", or give each font with its file: {name: "Noto Sans Bold", src: "./fonts/noto-sans-700.woff2"}.
```

## E23396

`Warning` `Module for Nuxt`

@nuxt/fonts gave no font file for a family of `image.fonts` of the module for Nuxt, so the images of `<MapJrImage>` draw its labels in the fallback font of Takumi. A provider of @nuxt/fonts must have the family: for the provider `local`, a file such as `public/fonts/noto-sans-400.woff2`. An entry of the family in `fonts.families` of nuxt.config without `global: true` also has this effect, because @nuxt/fonts then resolves the family only where the CSS of a page names it.

`Production build`

```text
[map-jr-gl] E23396 https://map-jr.org/e/23396 family=…
```

`Development build`

```text
nuxt.config: @nuxt/fonts found no font file for the family "<family>" of mapJr.image.fonts, so the images of <MapJrImage> draw its labels in the fallback font. Give the family a provider of @nuxt/fonts, such as a file in public/, and give it "global: true" where "fonts.families" names it.
```

## E33396

`Warning` `Module for Nuxt`

The build could not read a font file of `image.fonts` of the module for Nuxt: a file of the entry `{name, src}`, or a file that @nuxt/fonts resolved for a family. The images of `<MapJrImage>` then draw the labels of that font in the fallback font of Takumi. A relative path in `src` is relative to the folder of nuxt.config.

`Production build`

```text
[map-jr-gl] E33396 https://map-jr.org/e/33396 src=… fontName=… message=…
```

`Development build`

```text
nuxt.config: the font file <src> of "<fontName>" in mapJr.image.fonts could not be read, so the images of <MapJrImage> draw its labels in the fallback font. Check the path or the URL. The cause: <cause>
```

## E43396

`Error` `Module for Nuxt`

The image route of `<MapJrImage>` could not register a font of `image.fonts` of the module for Nuxt with Takumi, for example because the file is not a font in a format that Takumi reads (Takumi 2.20 reads WOFF2 and WOFF). The images draw the labels of that font in the fallback font. The cause says what failed.

`Production build`

```text
[map-jr-gl] E43396 https://map-jr.org/e/43396 family=… message=…
```

`Development build`

```text
<MapJrImage>: Takumi did not take the font "<family>" of mapJr.image.fonts, so the images draw its labels in the fallback font. The cause: <cause>
```

## E97

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E97 https://map-jr.org/e/97
```

`Development build`

```text
The container already has a map. Remove that map first: remove(), or destroy() in the main API.
```

## E897

`Warning` `Compat entry` `Development build only`

```text
setCenterElevation(): the map center is clamped to the ground, which replaces the height in the next frame, as in MapLibre GL JS. Call setCenterClampedToGround(false) first.
```

## E10897

`Warning` `Compat entry` `Development build only`

```text
jumpTo(): the map center is clamped to the ground, which replaces "elevation" in the next frame, as in MapLibre GL JS. Call setCenterClampedToGround(false) first.
```

## E20897

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E20897 https://map-jr.org/e/20897 meters=…
```

`Development build`

```text
setCenterElevation(<meters>): the height is not a number. Pass a number of meters, or null to put the center on the ground.
```

## E798

`Warning` `Both entries`

`Production build`

```text
[map-jr-gl] E798 https://map-jr.org/e/798 why=…
```

`Development build`

```text
Worker rendering unavailable, using the main thread: <why>
```

## E4498

`Warning` `Main API` `Development build only`

```text
<layer>: "<property>" has no effect: the map draws ambient occlusion on walls only (#4498). Remove the property.
```

## E4499

`Warning` `Main API` `Development build only`

```text
light: "shadow-intensity" has no effect: the map does not draw shadows yet (#4499). Remove the property.
```
<!-- messages:end -->
