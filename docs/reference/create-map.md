# Create a map

`createMap` creates a map in an element of your page. The second argument is the [description](description.md), an
object with everything that the map shows. `createMap` returns the [map](map.md), and its methods move the camera,
change the map and query features.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
```

## `createMap`

<!-- ref:MainExports.createMap:start -->
```ts
createMap(
  container: HTMLElement | string,
  spec: MapDescription,
): MapInstance
```

| Name | Type | Default | Description |
|---|---|---|---|
| `container` **required** | `HTMLElement \| string` | | The element, or the `id` of an element. |
| `spec` **required** | [`MapDescription`](description.md#mapdescription) | | The description of the map. |

**Returns:** [`MapInstance`](map.md#mapinstance). The map.
<!-- ref:MainExports.createMap:end -->

The map fills its container. An element with no height shows nothing, so set a height for the container in your CSS.

To remove the map, call [`map.destroy()`](map.md#destroy). Destroy the map before you create another map in the same
container.

## A browser without WebGL2

The map needs WebGL2. In a browser without WebGL2, the container shows the text "This browser cannot show the map." To
show your own content instead, call [`supported()`](exports.md#supported) before you create the map:

```js
import {createMap, supported} from '@map-jr/map-jr-gl';

const container = document.getElementById('map');
if (supported()) {
  createMap(container, {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  });
} else {
  container.textContent =
    'This browser cannot show the map. Our address is 1 Example Street.';
}
```

The text is in an element with the class `map-jr-unavailable`, which you can style with CSS.

## See also

- [The description](description.md), for every field of the second argument
- [The map](map.md), for the methods of the map
- [Quick start](../guide/getting-started.md), to create your first map
