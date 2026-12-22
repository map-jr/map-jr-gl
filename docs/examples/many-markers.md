# Draw 50,000 markers

A layer can draw tens of thousands of markers from one image and stay fast. This example draws each marker as a dot when
the map is zoomed out, and it changes 500 of them to pins at zoom 12. Click a marker to open a popup.

<!-- example:markers:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot =
  '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35,
    a = Math.random() * 2 * Math.PI;
  return {
    lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
    props: {color: colors[i % 5]},
  };
});
const some = places.slice(0, 500);
const pointsOf = list =>
  points(list, {lngLat: p => p.lngLat, properties: p => p.props});
const always = {
  'icon-image': 'dot',
  'icon-allow-overlap': true,
  'icon-ignore-placement': true,
};

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

let popup = null;
const map = createMap(container, {
  style,
  initialView: {center: NYC, zoom: 11.4},
  attribution: {compact: true},
  images: {dot, pin},
  data: {rest: pointsOf(places.slice(500)), some: pointsOf(some)},
  layers: [
    {id: 'dots', type: 'symbol', source: 'rest', layout: always},
    // Dots below zoom 12, pins from zoom 12.
    {
      id: 'dots-below-pins',
      type: 'symbol',
      source: 'some',
      maxzoom: 12,
      layout: always,
    },
    // Pins hide when they would overlap.
    {
      id: 'pins',
      type: 'symbol',
      source: 'some',
      minzoom: 12,
      layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
    },
  ],
  interactiveLayers: ['pins', 'dots-below-pins', 'dots'],
  onClick: e => {
    popup?.remove();
    popup = null;
    const marker = e.features[0];
    if (!marker) return;
    const at = marker.geometry.coordinates,
      text = document.createElement('div');
    text.textContent = `Marker at ${at.map(v => v.toFixed(3)).join(', ')}`;
    popup = map.overlay(text, {
      lngLat: at,
      popup: true,
      offset: [0, marker.layer.id === 'pins' ? -30 : -6],
      onClose: () => {
        popup?.remove();
        popup = null;
      },
    });
  },
});

map.listen('stats', e => {
  readout.textContent = `50,000 markers, ${e.fps.toFixed(0)} frames per second. Past zoom 12, 500 of them become pins.`;
});
readout.textContent =
  '50,000 markers. Zoom in past 12: 500 of them become pins. Click one.';
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, Popup} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot =
  '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35,
    a = Math.random() * 2 * Math.PI;
  return {
    lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
    props: {color: colors[i % 5]},
  };
});
const some = places.slice(0, 500);

const points = list => ({
  type: 'FeatureCollection',
  features: list.map((place, id) => ({
    type: 'Feature',
    id,
    properties: place.props,
    geometry: {type: 'Point', coordinates: place.lngLat},
  })),
});

const map = new Map({
  container: 'map',
  style,
  center: NYC,
  zoom: 11.4,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);

map.on('load', async () => {
  await map.addImage('dot', dot);
  await map.addImage('pin', pin);
  map.addSource('rest', {type: 'geojson', data: points(places.slice(500))});
  map.addSource('some', {type: 'geojson', data: points(some)});
  const always = {
    'icon-image': 'dot',
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  };
  map.addLayer({id: 'dots', type: 'symbol', source: 'rest', layout: always});
  // Dots below zoom 12, pins from zoom 12.
  map.addLayer({
    id: 'dots-below-pins',
    type: 'symbol',
    source: 'some',
    maxzoom: 12,
    layout: always,
  });
  // Pins hide when they would overlap.
  map.addLayer({
    id: 'pins',
    type: 'symbol',
    source: 'some',
    minzoom: 12,
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  });
});

let popup = null;
for (const id of ['pins', 'dots-below-pins', 'dots'])
  map.on('click', id, e => {
    const at = e.features[0].geometry.coordinates;
    popup?.remove();
    popup = new Popup({offset: id === 'pins' ? 30 : 6})
      .setLngLat(at)
      .setText(`Marker at ${at.map(v => v.toFixed(3)).join(', ')}`)
      .addTo(map);
  });
map.on('stats', e => {
  const fps = e.fps.toFixed(0);
  readout.textContent = `50,000 markers, ${fps} frames per second.`;
});
```

**Vue**

```vue [Vue]
<script setup>
import {shallowRef} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot =
  '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35,
    a = Math.random() * 2 * Math.PI;
  return {
    lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
    props: {color: colors[i % 5]},
  };
});
const some = places.slice(0, 500);
const pointsOf = list =>
  points(list, {lngLat: p => p.lngLat, properties: p => p.props});
// A plain object, so that Vue doesn't make 50,000 points reactive.
const data = {rest: pointsOf(places.slice(500)), some: pointsOf(some)};
const always = {
  'icon-image': 'dot',
  'icon-allow-overlap': true,
  'icon-ignore-placement': true,
};
const layers = [
  {id: 'dots', type: 'symbol', source: 'rest', layout: always},
  // Dots below zoom 12, pins from zoom 12.
  {
    id: 'dots-below-pins',
    type: 'symbol',
    source: 'some',
    maxzoom: 12,
    layout: always,
  },
  // Pins hide when they would overlap.
  {
    id: 'pins',
    type: 'symbol',
    source: 'some',
    minzoom: 12,
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  },
];
const selected = shallowRef(null);
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: NYC, zoom: 11.4}"
      :images="{dot, pin}"
      :data="data"
      :layers="layers"
      :interactive-layers="['pins', 'dots-below-pins', 'dots']"
      @click="e => (selected = e.features[0] ?? null)"
    >
      <MapOverlay
        v-if="selected"
        :lng-lat="selected.geometry.coordinates"
        :offset="[0, selected.layer.id === 'pins' ? -30 : -6]"
        popup
        @close="selected = null"
      >
        Marker at
        {{ selected.geometry.coordinates.map(v => v.toFixed(3)).join(', ') }}
      </MapOverlay>
    </MapJr>
  </div>
</template>
```

**React**

```jsx [React]
import {useMemo, useState} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const dot =
  '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
const places = Array.from({length: 50000}, (_, i) => {
  const r = Math.sqrt(Math.random()) * 0.35,
    a = Math.random() * 2 * Math.PI;
  return {
    lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
    props: {color: colors[i % 5]},
  };
});
const some = places.slice(0, 500);
const pointsOf = list =>
  points(list, {lngLat: p => p.lngLat, properties: p => p.props});
const always = {
  'icon-image': 'dot',
  'icon-allow-overlap': true,
  'icon-ignore-placement': true,
};
const layers = [
  {id: 'dots', type: 'symbol', source: 'rest', layout: always},
  // Dots below zoom 12, pins from zoom 12.
  {
    id: 'dots-below-pins',
    type: 'symbol',
    source: 'some',
    maxzoom: 12,
    layout: always,
  },
  // Pins hide when they would overlap.
  {
    id: 'pins',
    type: 'symbol',
    source: 'some',
    minzoom: 12,
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
  },
];

export default function Markers() {
  const [selected, setSelected] = useState(null);
  const images = useMemo(() => ({dot, pin}), []);
  // Keep the same object between renders, or the map loads the data again.
  const data = useMemo(
    () => ({rest: pointsOf(places.slice(500)), some: pointsOf(some)}),
    [],
  );

  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle={style}
        initialView={{center: NYC, zoom: 11.4}}
        images={images}
        data={data}
        layers={layers}
        interactiveLayers={['pins', 'dots-below-pins', 'dots']}
        onClick={e => setSelected(e.features[0] ?? null)}
      >
        {selected && (
          <MapOverlay
            lngLat={selected.geometry.coordinates}
            offset={[0, selected.layer.id === 'pins' ? -30 : -6]}
            popup
            onClose={() => setSelected(null)}
          >
            Marker at{' '}
            {selected.geometry.coordinates.map(v => v.toFixed(3)).join(', ')}
          </MapOverlay>
        )}
      </MapJr>
    </div>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {points} from '@map-jr/map-jr-gl';

  const NYC = [-74.0065, 40.7085];
  const dot =
    '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
  const pin =
    '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

  const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
  const places = Array.from({length: 50000}, (_, i) => {
    const r = Math.sqrt(Math.random()) * 0.35,
      a = Math.random() * 2 * Math.PI;
    return {
      lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
      props: {color: colors[i % 5]},
    };
  });
  const some = places.slice(0, 500);
  const pointsOf = list =>
    points(list, {lngLat: p => p.lngLat, properties: p => p.props});
  const always = {
    'icon-image': 'dot',
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  };

  let map = null,
    popup = null;
  let text = $state(
    '50,000 markers. Zoom in past 12: 500 of them become pins. Click one.',
  );
  // A plain object, so that Svelte doesn't make 50,000 points reactive.
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: NYC, zoom: 11.4},
    attribution: {compact: true},
    images: {dot, pin},
    data: {rest: pointsOf(places.slice(500)), some: pointsOf(some)},
    layers: [
      {id: 'dots', type: 'symbol', source: 'rest', layout: always},
      // Dots below zoom 12, pins from zoom 12.
      {
        id: 'dots-below-pins',
        type: 'symbol',
        source: 'some',
        maxzoom: 12,
        layout: always,
      },
      // Pins hide when they would overlap.
      {
        id: 'pins',
        type: 'symbol',
        source: 'some',
        minzoom: 12,
        layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
      },
    ],
    interactiveLayers: ['pins', 'dots-below-pins', 'dots'],
    onClick: e => {
      popup?.remove();
      popup = null;
      const marker = e.features[0];
      if (!marker) return;
      const at = marker.geometry.coordinates,
        content = document.createElement('div');
      content.textContent = `Marker at ${at.map(v => v.toFixed(3)).join(', ')}`;
      popup = map.overlay(content, {
        lngLat: at,
        popup: true,
        offset: [0, marker.layer.id === 'pins' ? -30 : -6],
        onClose: () => {
          popup?.remove();
          popup = null;
        },
      });
    },
  };

  function ready(instance) {
    map = instance;
    map.listen(
      'stats',
      e =>
        (text = `50,000 markers, ${e.fps.toFixed(0)} frames per second. Past zoom 12, 500 of them become pins.`),
    );
  }
</script>

<div use:mapJr={{description, ready}} style="height: 500px"></div>
<p>{text}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Tens of thousands of markers, drawn on the canvas</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="11.4"
  interactive-layers="pins dots-below-pins dots"
  style="height: 500px"
></map-jr>
<p id="readout">
  50,000 markers. Zoom in past 12: 500 of them become pins. Click one.
</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {points} from '@map-jr/map-jr-gl';

  const NYC = [-74.0065, 40.7085];
  const dot =
    '<svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.5" fill="{{color}}" stroke="#fff" stroke-width="1.5"/></svg>';
  const pin =
    '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';

  const colors = ['#d6453d', '#2f7fd1', '#2e9d5b', '#8a4fd3', '#e08a1e'];
  const places = Array.from({length: 50000}, (_, i) => {
    const r = Math.sqrt(Math.random()) * 0.35,
      a = Math.random() * 2 * Math.PI;
    return {
      lngLat: [NYC[0] + r * Math.cos(a) * 1.3, NYC[1] + r * Math.sin(a)],
      props: {color: colors[i % 5]},
    };
  });
  const some = places.slice(0, 500);
  const pointsOf = list =>
    points(list, {lngLat: p => p.lngLat, properties: p => p.props});
  const always = {
    'icon-image': 'dot',
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  };

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.attribution = {compact: true};
  map.images = {dot, pin};
  map.data = {rest: pointsOf(places.slice(500)), some: pointsOf(some)};
  map.layers = [
    {id: 'dots', type: 'symbol', source: 'rest', layout: always},
    // Dots below zoom 12, pins
    // from zoom 12.
    {
      id: 'dots-below-pins',
      type: 'symbol',
      source: 'some',
      maxzoom: 12,
      layout: always,
    },
    // Pins hide when they would
    // overlap.
    {
      id: 'pins',
      type: 'symbol',
      source: 'some',
      minzoom: 12,
      layout: {'icon-image': 'pin', 'icon-anchor': 'bottom'},
    },
  ];
  let popup = null;
  map.addEventListener('map-click', event => {
    popup?.remove();
    popup = null;
    const marker = event.detail.features[0];
    if (!marker) return;
    const at = marker.geometry.coordinates,
      text = document.createElement('div');
    text.textContent = `Marker at ${at.map(v => v.toFixed(3)).join(', ')}`;
    popup = map.map.overlay(text, {
      lngLat: at,
      popup: true,
      offset: [0, marker.layer.id === 'pins' ? -30 : -6],
      onClose: () => {
        popup?.remove();
        popup = null;
      },
    });
  });
  map.addEventListener('map-stats', event => {
    readout.textContent = `50,000 markers, ${event.detail.fps.toFixed(0)} frames per second. Past zoom 12, 500 of them become pins.`;
  });
</script>
```
<!-- example:markers:end -->

## Keep a large layer fast

`icon-allow-overlap` and `icon-ignore-placement` tell the map to draw every icon without checking whether it overlaps
another icon or a label. This check takes most of the time in a large layer, and these settings turn it on again:

- **Text in the same layer.** Put the names in a second layer, and set its `minzoom` so that the names appear only when the
  map is zoomed in.
- **A different `icon-color` for each marker.** Use `{{color}}` in the SVG image instead.
- **A different `icon-anchor` or `icon-offset` for each marker.** Use one layer for each value.
- **`symbol-sort-key`.** Put the markers that belong on top in a separate layer.

## See also

- [Markers and popups](../guide/markers-and-popups.md), to add a few markers with HTML
- [Group points into clusters](clusters.md), to show fewer markers when the map is zoomed out
