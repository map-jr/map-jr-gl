# Draw road shields

This map draws a shield with the road number on each main road. There are too many road numbers to prepare an image for each
one, so the code creates a shield when the map needs it. Move the map to other roads to see the number of shields below
the map grow.

<!-- example:shields:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const style = {
  version: 8,
  sources: {
    openmaptiles: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'},
  },
  layers: [
    {id: 'land', type: 'background', paint: {'background-color': '#f2efe9'}},
    {
      id: 'water',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      paint: {'fill-color': '#aad3df'},
    },
    {
      id: 'roads',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      filter: [
        'match',
        ['get', 'class'],
        ['motorway', 'trunk', 'primary'],
        true,
        false,
      ],
      paint: {
        'line-color': '#e3a04f',
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 4],
      },
    },
    {
      id: 'shields',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'transportation_name',
      filter: ['has', 'route_1_ref'],
      layout: {
        'icon-image': [
          'concat',
          'shield|',
          ['coalesce', ['get', 'route_1_network'], ''],
          '|',
          ['get', 'route_1_ref'],
        ],
        'symbol-placement': 'line',
        'symbol-spacing': 300,
        'icon-rotation-alignment': 'viewport',
      },
    },
  ],
};

function shield(name) {
  const [, network, ref] = name.split('|');
  // The number comes from the tiles, so escape the characters that XML
  // reserves.
  const text = ref.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
  const width = 10 + 7 * ref.length;
  const [fill, color] =
    network === 'US:I'
      ? ['#2a57a5', '#fff']
      : network === 'US:US'
        ? ['#fff', '#222']
        : ['#fdf6d8', '#5b4f1f'];
  return (
    `<svg viewBox="0 0 ${width} 20"><rect x="1" y="1" width="${width - 2}" height="18" rx="4" fill="${fill}" stroke="#222" stroke-width="1.2"/>` +
    `<text x="${width / 2}" y="14.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="${color}">${text}</text></svg>`
  );
}

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

const map = createMap(container, {
  style,
  initialView: {center: [-74.0, 40.75], zoom: 10.5},
  attribution: {compact: true},
});

map.listen('styleimagemissing', e => {
  if (!e.id.startsWith('shield|')) return;
  map.patch({images: {[e.id]: shield(e.id)}});
  const made = Object.keys(map.description.images).length;
  readout.textContent = `${made} shields made so far`;
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = {
  version: 8,
  sources: {
    openmaptiles: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'},
  },
  layers: [
    {id: 'land', type: 'background', paint: {'background-color': '#f2efe9'}},
    {
      id: 'water',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      paint: {'fill-color': '#aad3df'},
    },
    {
      id: 'roads',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      filter: [
        'match',
        ['get', 'class'],
        ['motorway', 'trunk', 'primary'],
        true,
        false,
      ],
      paint: {
        'line-color': '#e3a04f',
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 4],
      },
    },
    {
      id: 'shields',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'transportation_name',
      filter: ['has', 'route_1_ref'],
      layout: {
        'icon-image': [
          'concat',
          'shield|',
          ['coalesce', ['get', 'route_1_network'], ''],
          '|',
          ['get', 'route_1_ref'],
        ],
        'symbol-placement': 'line',
        'symbol-spacing': 300,
        'icon-rotation-alignment': 'viewport',
      },
    },
  ],
};

function shield(name) {
  const [, network, ref] = name.split('|');
  // The number comes from the tiles, so escape the characters that XML
  // reserves.
  const text = ref.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
  const width = 10 + 7 * ref.length;
  const [fill, color] =
    network === 'US:I'
      ? ['#2a57a5', '#fff']
      : network === 'US:US'
        ? ['#fff', '#222']
        : ['#fdf6d8', '#5b4f1f'];
  return (
    `<svg viewBox="0 0 ${width} 20"><rect x="1" y="1" width="${width - 2}" height="18" rx="4" fill="${fill}" stroke="#222" stroke-width="1.2"/>` +
    `<text x="${width / 2}" y="14.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="${color}">${text}</text></svg>`
  );
}

const map = new Map({
  container: 'map',
  style,
  center: [-74.0, 40.75],
  zoom: 10.5,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
map.getContainer().after(readout);

let made = 0;
map.on('styleimagemissing', e => {
  if (!e.id.startsWith('shield|')) return;
  map.addImage(e.id, shield(e.id));
  readout.textContent = `${++made} shields made so far`;
});
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = {
  version: 8,
  sources: {
    openmaptiles: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'},
  },
  layers: [
    {id: 'land', type: 'background', paint: {'background-color': '#f2efe9'}},
    {
      id: 'water',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      paint: {'fill-color': '#aad3df'},
    },
    {
      id: 'roads',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      filter: [
        'match',
        ['get', 'class'],
        ['motorway', 'trunk', 'primary'],
        true,
        false,
      ],
      paint: {
        'line-color': '#e3a04f',
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 4],
      },
    },
    {
      id: 'shields',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'transportation_name',
      filter: ['has', 'route_1_ref'],
      layout: {
        'icon-image': [
          'concat',
          'shield|',
          ['coalesce', ['get', 'route_1_network'], ''],
          '|',
          ['get', 'route_1_ref'],
        ],
        'symbol-placement': 'line',
        'symbol-spacing': 300,
        'icon-rotation-alignment': 'viewport',
      },
    },
  ],
};

function shield(name) {
  const [, network, ref] = name.split('|');
  // The number comes from the tiles, so escape the characters that XML
  // reserves.
  const text = ref.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
  const width = 10 + 7 * ref.length;
  const [fill, color] =
    network === 'US:I'
      ? ['#2a57a5', '#fff']
      : network === 'US:US'
        ? ['#fff', '#222']
        : ['#fdf6d8', '#5b4f1f'];
  return (
    `<svg viewBox="0 0 ${width} 20"><rect x="1" y="1" width="${width - 2}" height="18" rx="4" fill="${fill}" stroke="#222" stroke-width="1.2"/>` +
    `<text x="${width / 2}" y="14.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="${color}">${text}</text></svg>`
  );
}

const images = shallowRef({});
function addShield(e) {
  if (e.id.startsWith('shield|'))
    images.value = {...images.value, [e.id]: shield(e.id)};
}
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-74.0, 40.75], zoom: 10.5}"
    :images="images"
    :attribution="{compact: true}"
    @styleimagemissing="addShield"
  />
  <p>{{ Object.keys(images).length }} shields made so far</p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = {
  version: 8,
  sources: {
    openmaptiles: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'},
  },
  layers: [
    {id: 'land', type: 'background', paint: {'background-color': '#f2efe9'}},
    {
      id: 'water',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      paint: {'fill-color': '#aad3df'},
    },
    {
      id: 'roads',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      filter: [
        'match',
        ['get', 'class'],
        ['motorway', 'trunk', 'primary'],
        true,
        false,
      ],
      paint: {
        'line-color': '#e3a04f',
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 4],
      },
    },
    {
      id: 'shields',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'transportation_name',
      filter: ['has', 'route_1_ref'],
      layout: {
        'icon-image': [
          'concat',
          'shield|',
          ['coalesce', ['get', 'route_1_network'], ''],
          '|',
          ['get', 'route_1_ref'],
        ],
        'symbol-placement': 'line',
        'symbol-spacing': 300,
        'icon-rotation-alignment': 'viewport',
      },
    },
  ],
};

function shield(name) {
  const [, network, ref] = name.split('|');
  // The number comes from the tiles, so escape the characters that XML
  // reserves.
  const text = ref.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
  const width = 10 + 7 * ref.length;
  const [fill, color] =
    network === 'US:I'
      ? ['#2a57a5', '#fff']
      : network === 'US:US'
        ? ['#fff', '#222']
        : ['#fdf6d8', '#5b4f1f'];
  return (
    `<svg viewBox="0 0 ${width} 20"><rect x="1" y="1" width="${width - 2}" height="18" rx="4" fill="${fill}" stroke="#222" stroke-width="1.2"/>` +
    `<text x="${width / 2}" y="14.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="${color}">${text}</text></svg>`
  );
}

export default function Shields() {
  const [images, setImages] = useState({});
  function addShield(e) {
    if (e.id.startsWith('shield|'))
      setImages(made => ({...made, [e.id]: shield(e.id)}));
  }

  return (
    <>
      <MapJr
        mapStyle={style}
        initialView={{center: [-74.0, 40.75], zoom: 10.5}}
        images={images}
        attribution={{compact: true}}
        onStyleimagemissing={addShield}
      />
      <p>{Object.keys(images).length} shields made so far</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const style = {
    version: 8,
    sources: {
      openmaptiles: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      },
    },
    layers: [
      {id: 'land', type: 'background', paint: {'background-color': '#f2efe9'}},
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: {'fill-color': '#aad3df'},
      },
      {
        id: 'roads',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: [
          'match',
          ['get', 'class'],
          ['motorway', 'trunk', 'primary'],
          true,
          false,
        ],
        paint: {
          'line-color': '#e3a04f',
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 4],
        },
      },
      {
        id: 'shields',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        filter: ['has', 'route_1_ref'],
        layout: {
          'icon-image': [
            'concat',
            'shield|',
            ['coalesce', ['get', 'route_1_network'], ''],
            '|',
            ['get', 'route_1_ref'],
          ],
          'symbol-placement': 'line',
          'symbol-spacing': 300,
          'icon-rotation-alignment': 'viewport',
        },
      },
    ],
  };

  function shield(name) {
    const [, network, ref] = name.split('|');
    // The number comes from the tiles, so escape the characters that XML
    // reserves.
    const text = ref.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
    const width = 10 + 7 * ref.length;
    const [fill, color] =
      network === 'US:I'
        ? ['#2a57a5', '#fff']
        : network === 'US:US'
          ? ['#fff', '#222']
          : ['#fdf6d8', '#5b4f1f'];
    return (
      `<svg viewBox="0 0 ${width} 20"><rect x="1" y="1" width="${width - 2}" height="18" rx="4" fill="${fill}" stroke="#222" stroke-width="1.2"/>` +
      `<text x="${width / 2}" y="14.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="${color}">${text}</text></svg>`
    );
  }

  let images = $state.raw({});
  const description = $derived({
    style,
    initialView: {center: [-74.0, 40.75], zoom: 10.5},
    images,
    attribution: {compact: true},
  });

  function ready(map) {
    map.listen('styleimagemissing', e => {
      if (e.id.startsWith('shield|'))
        images = {...images, [e.id]: shield(e.id)};
    });
  }
</script>

<div use:mapJr={{description, ready}} style="height: 500px"></div>
<p>{Object.keys(images).length} shields made so far</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Highway shields that the page draws</title>
<map-jr
  id="map"
  center="-74.0,40.75"
  zoom="10.5"
  attribution-compact
  style="height: 500px"
></map-jr>
<p id="readout"></p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const style = {
    version: 8,
    sources: {
      openmaptiles: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      },
    },
    layers: [
      {id: 'land', type: 'background', paint: {'background-color': '#f2efe9'}},
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: {'fill-color': '#aad3df'},
      },
      {
        id: 'roads',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: [
          'match',
          ['get', 'class'],
          ['motorway', 'trunk', 'primary'],
          true,
          false,
        ],
        paint: {
          'line-color': '#e3a04f',
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 4],
        },
      },
      {
        id: 'shields',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        filter: ['has', 'route_1_ref'],
        layout: {
          'icon-image': [
            'concat',
            'shield|',
            ['coalesce', ['get', 'route_1_network'], ''],
            '|',
            ['get', 'route_1_ref'],
          ],
          'symbol-placement': 'line',
          'symbol-spacing': 300,
          'icon-rotation-alignment': 'viewport',
        },
      },
    ],
  };

  function shield(name) {
    const [, network, ref] = name.split('|');
    // The number comes from the
    // tiles, so escape the
    // characters that XML
    // reserves.
    const text = ref.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
    const width = 10 + 7 * ref.length;
    const [fill, color] =
      network === 'US:I'
        ? ['#2a57a5', '#fff']
        : network === 'US:US'
          ? ['#fff', '#222']
          : ['#fdf6d8', '#5b4f1f'];
    return (
      `<svg viewBox="0 0 ${width} 20"><rect x="1" y="1" width="${width - 2}" height="18" rx="4" fill="${fill}" stroke="#222" stroke-width="1.2"/>` +
      `<text x="${width / 2}" y="14.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="${color}">${text}</text></svg>`
    );
  }

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.mapStyle = style;
  map.images = {};

  map.addEventListener('map-styleimagemissing', event => {
    const name = event.detail.id;
    if (!name.startsWith('shield|')) return;
    map.images = {...map.images, [name]: shield(name)};
    const made = Object.keys(map.images).length;
    readout.textContent = `${made} shields made so far`;
  });
</script>
```
<!-- example:shields:end -->

- The layer asks for an image with a name such as `shield|US:I|95`, which contains the network and the number of the road.
  The map does not have this image, so it sends the event `styleimagemissing` with the name in `id`.
- In `<map-jr>`, the event is `map-styleimagemissing`, and the name is in `event.detail.id`.
- The code creates an SVG from the name and adds it under the same name. The map then draws the shield.
- The road number comes from the map data, so the code replaces the characters that have a meaning in SVG.

## See also

- [Icons and labels](../guide/images-and-fonts.md), for icons that you know in advance
- [`images`](../reference/description.md#images), for every form of an image
