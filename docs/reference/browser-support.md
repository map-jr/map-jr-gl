# Browser support

Map Jr. GL works in browsers with WebGL2 and ES modules. The current versions of Chrome, Edge, Firefox and Safari have
both. Both entries need the same features.

## What a browser needs

| Feature | In a browser that does not have it |
|---|---|
| WebGL2 | The map shows the text "This browser cannot show the map." See [Show something else when the browser cannot draw the map](../guide/deploy.md#show-something-else-when-the-browser-cannot-draw-the-map) to show your own content. |
| ES modules | The library does not load. |
| ES2022 | The library does not load. Most bundlers can compile the library for an older browser. |

## Choose the renderer

The map can draw in a worker or on the main thread. A map that draws in a worker leaves the main thread free, so the
rest of your page stays responsive. Both renderers draw the same map.

The default, `renderer: 'auto'`, draws in a worker when the browser supports it. Older versions of Safari draw on the
main thread. Set `renderer: 'main'` in two cases:

- The map has a layer with `type: 'custom'`. Without this setting, the map moves to the main thread when you add the
  layer, and it loads its tiles again.
- You want to find out whether a problem comes from the worker.

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  renderer: 'main',
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
  renderer: 'main',
});
```

To find out which renderer a map uses, read `map.state.get().renderer` after the map has loaded. With the MapLibre
compat entry, read `map.renderer`.

## Tested browsers

Automatic tests run after each change in these browsers, on virtual machines:

| System | Chromium | Firefox | WebKit |
|---|---|---|---|
| macOS | Worker | Worker | Worker |
| Linux | Worker | Worker | Main thread |
| Windows | Worker | Worker | Main thread |

Each cell is the renderer that `'auto'` chooses. WebKit is the engine of Safari, but the tests do not run in Safari
itself, on a phone or on a tablet. To try the map on a device, open the [benchmark page](https://map-jr.org/bench/)
there.

## Test on a phone

Serve your page over https when you test on an iPhone or an iPad. On iOS, JavaScript runs much slower on a page over
plain http, such as the address of your computer in the local network. The map then looks slower than it is.
