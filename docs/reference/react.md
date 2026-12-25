# React

`@map-jr/map-jr-gl/react` has the component `MapJr`, components for markers, popups and images, and two hooks. It works
with React 18 and 19. See [React and Next.js](../guide/react.md) for a step-by-step guide.

```jsx
import {useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

export function OfficeMap() {
  const [selected, setSelected] = useState(null);
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.0065, 40.7085], zoom: 15}}
        controls={[navigation()]}
        interactiveLayers={['poi_z14', 'poi_z15', 'poi_z16']}
        onClick={event =>
          setSelected(
            event.features[0]
              ? {lngLat: event.lngLat, name: event.features[0].properties.name}
              : null,
          )
        }
      >
        {selected && (
          <MapOverlay
            lngLat={selected.lngLat}
            popup
            onClose={() => setSelected(null)}
          >
            {selected.name}
          </MapOverlay>
        )}
      </MapJr>
    </div>
  );
}
```

## `MapJr`

`MapJr` fills its parent element, so set a height for the parent. Each field of the [description](description.md) is a
prop with the same name, and `style` is `mapStyle`. The component also has these props:

<!-- ref:ReactMapJrProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `mapStyle` **required** | [`MapDescription`](description.md#mapdescription)`['style']` | | The style: a style object, the URL of a style, or `{light, dark}`. |
| `onViewChange` | `(view: `[`View`](state.md#view)`) => void` | | Called with the first view once, before `load`, and then with the new view at each change of the view. |
| `onHover` | `(event: MapPointer) => void` | | Called at each move of the pointer while features of `interactiveLayers` are under it, and when those features change, with `{point, lngLat, features}` (the top feature first). |
| `onLoad` | `() => void` | | Called when the style and the first tiles have loaded. |
| `onIdle` | `() => void` | | Called each time the camera is still and nothing loads. |
| `onError` | `(error: MapError, info: MapErrorInfo) => void` | | Called with each error of the map. |
| [`firstView`](#firstview) | `string` | | The first view rendered on a server, as HTML: `html` of the result of `renderFirstView` from `@map-jr/map-jr-gl/server`. |
| [`startOnVisible`](#startonvisible) | `boolean` | `false` | Whether the map starts when the element comes into the viewport, not when the component mounts. |
| `className` | `string` | | A CSS class to add to the element, after the class `map-jr-react`. |
| `style` | `CSSProperties` | | The CSS style of the element, merged over `{position: 'relative', width: '100%', height: '100%'}`. |
| `children` | `ReactNode` | | `MapOverlay` elements, and other content over the map, which needs `position: absolute`. |
<!-- ref:ReactMapJrProps:end -->

### Data in props

You can write lists and objects such as `controls={[navigation()]}` directly in the JSX. For
[`data`](description.md#data), create the object once or with `useMemo`, because each new object loads the data again:

```jsx
import {useMemo} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export function Stations({stations}) {
  // A new FeatureCollection only when the list of stations changes.
  const data = useMemo(
    () => ({
      stations: {
        type: 'FeatureCollection',
        features: stations.map(s => ({
          type: 'Feature',
          properties: {name: s.name},
          geometry: {type: 'Point', coordinates: s.lngLat},
        })),
      },
    }),
    [stations],
  );
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.0065, 40.7085], zoom: 12}}
        data={data}
        layers={[
          {
            id: 'stations',
            type: 'circle',
            source: 'stations',
            paint: {'circle-radius': 6, 'circle-color': '#d6453d'},
          },
        ]}
      />
    </div>
  );
}
```

### The controls that change the map

The controls [`terrain()`](controls.md#terrain), [`colorScheme()`](controls.md#colorscheme) and
[`styles()`](controls.md#styles) change the map after a click. Keep the new value in state and pass it back as a prop.
The next render otherwise replaces the choice of the user.

```jsx
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

export function Relief() {
  // null: flat until the user clicks the button.
  const [relief, setRelief] = useState(null);
  return (
    <div style={{height: 500}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation.json"
        initialView={{center: [7.6586, 45.9763], zoom: 12.4, pitch: 60}}
        terrain={relief}
        controls={[
          navigation(),
          terrain({
            source: 'terrarium',
            exaggeration: 1.5,
            onTerrainChange: setRelief,
          }),
        ]}
      />
    </div>
  );
}
```

### Events

Write `on` and the name of an [event](events.md#mapevents) to listen to it, such as `onMoveend` or `onSourcedata`. The
handler receives the event object. The prop for `style.load` is `onStyleload`.

`onClick`, `onFeatureDrag` and `onViewChange` are fields of the [description](description.md#mapdescription), and
`onHover`, `onLoad`, `onIdle` and `onError` are in the table above. `onHover` receives `features: []` when the pointer
leaves the features.

### The ref

A ref on `MapJr` holds the [map](map.md), for methods such as `moveTo` and `queryFeatures`. Use the ref in an event
handler or in `onLoad`, because the map does not exist during the first render.

```jsx
import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export function ZoomToCity() {
  const map = useRef(null);
  return (
    <div style={{height: 400}}>
      <button
        onClick={() =>
          map.current?.moveTo({
            center: [-74.0065, 40.7085],
            zoom: 11,
            duration: 800,
          })
        }
      >
        New York
      </button>
      <MapJr
        ref={map}
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [0, 20], zoom: 1}}
      />
    </div>
  );
}
```

### Plugins for MapLibre GL JS

Pass plugins such as deck.gl in the prop [`plugins`](description.md#plugins) from the first render. Create each plugin
once, with `useState` or `useMemo`. See [Use deck.gl and other plugins](../examples/plugins.md) for a complete
component.

### `startOnVisible`

With `startOnVisible`, the map starts when the user scrolls to it. Use it for a map far down a page.

### `firstView`

`firstView` shows an image of the map from the server until the map has loaded. Pass the `html` of
[`renderFirstView`](server.md#renderfirstview). In Next.js, render the first view in a server component:

```jsx
import {renderFirstView, firstViewOptions} from '@map-jr/map-jr-gl/server';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const initialView = {center: [-74.0065, 40.7085], zoom: 13.6};

export default async function Page() {
  // The same style and view as the map in the browser, at the size that the map
  // has on most screens (800 by 500 pixels unless the second argument of
  // firstViewOptions says otherwise).
  const {html: firstView} = await renderFirstView(
    firstViewOptions({style, initialView}),
  );
  return (
    <div style={{height: 500}}>
      <MapJr mapStyle={style} initialView={initialView} firstView={firstView} />
    </div>
  );
}
```

See [Server rendering](../guide/server-rendering.md) for the size of the image, dark mode and caching.

## `MapOverlay`

`MapOverlay` places its children on the map, as a marker or as a popup. Use it inside `MapJr`. Its props are the options
of [`overlay`](map.md#overlayoptions). Without children, it shows a pin, and the prop `color` sets the color of the pin.

```jsx
import {useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';

export function HomePicker() {
  const [home, setHome] = useState([-74.0065, 40.7085]);
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: home, zoom: 14}}
      >
        <MapOverlay lngLat={home} anchor="bottom" draggable onDragEnd={setHome}>
          <div
            style={{
              background: '#d6453d',
              color: '#fff',
              padding: '4px 8px',
              borderRadius: 4,
            }}
          >
            Home
          </div>
        </MapOverlay>
      </MapJr>
    </div>
  );
}
```

A popup shows a close button when you set `onClose`. To draw many points, use a layer: see
[Show many markers](../examples/many-markers.md).

## `MapImage`

`MapImage` adds an image that your layers can use in `icon-image`. Use it inside `MapJr`. The image is an `<svg>` in the
children, or the URL in `src`.

<!-- ref:ReactMapImageProps:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The name of the image, for `icon-image` of a style layer. |
| `params` | `readonly string[]` | | The names of the image parameters. |
| `src` | `string` | | The URL of an image, instead of an SVG in `children`. |
| `width` | `number` | | The width in CSS pixels. |
| `height` | `number` | | The height in CSS pixels. |
| `pixelRatio` | `number` | `1` | The number of image pixels for one CSS pixel, for example 2 for an image "@2x". |
| `children` | `ReactNode \| ((params: Record<P, string>) => ReactNode)` | | An `<svg>` element, or a function that receives the parameters and returns one. |
<!-- ref:ReactMapImageProps:end -->

To draw the image in several colors, list the names of its values in `params` and write a function that returns the SVG.
Each feature sets the values from its properties:

```jsx
import {MapJr, MapImage} from '@map-jr/map-jr-gl/react';

const places = {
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

export function Places() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.996, 40.73], zoom: 11.5}}
        sources={{places: {type: 'geojson', data: places}}}
        layers={[
          {
            id: 'places',
            type: 'symbol',
            source: 'places',
            layout: {
              'icon-image': 'pin',
              'icon-anchor': 'bottom',
              'icon-allow-overlap': true,
            },
          },
        ]}
      >
        <MapImage name="pin" params={['color']}>
          {({color}) => (
            <svg viewBox="0 0 24 31">
              <path
                fill={color}
                stroke="#fff"
                d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"
              />
            </svg>
          )}
        </MapImage>
      </MapJr>
    </div>
  );
}
```

See [Icons and labels](../guide/images-and-fonts.md) for more examples.

## `useMap`

`useMap()` returns the [map](map.md#mapinstance), or `null` until the map is created. Call it in a component inside
`MapJr`.

## `useMapState`

`useMapState(select)` returns a part of the map's [state](state.md#mapstate), and renders the component again when that
part changes. It returns `undefined` until the map is created.

| Parameter | Type | Description |
|---|---|---|
| `select` **required** | `(state: MapState) => T` | Returns the part of the state that you need, such as `state.view.zoom`. |
| `map` | `MapInstance \| null` | The map to read. The default is the map of the `MapJr` above the component. |

```jsx
import {MapJr, useMap, useMapState} from '@map-jr/map-jr-gl/react';

function ZoomButton() {
  const map = useMap();
  const zoom = useMapState(state => state.view.zoom);
  return (
    <button
      style={{position: 'absolute', top: 8, left: 8}}
      onClick={() => map?.moveTo({zoom: zoom + 1, duration: 300})}
    >
      Zoom {zoom?.toFixed(1)}
    </button>
  );
}

export function ZoomMap() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.0065, 40.7085], zoom: 12}}
      >
        <ZoomButton />
      </MapJr>
    </div>
  );
}
```

To combine several values, return an object: `state => ({zoom: state.view.zoom, pitch: state.view.pitch})`. To read the
state once in an event handler, call `map.state.get()`.

## See also

- [The description](description.md), for every field that is also a prop of `MapJr`
- [React and Next.js](../guide/react.md#example-a-store-finder), for a complete store finder
