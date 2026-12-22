# Icons and labels

A `symbol` layer draws an icon, a text or both at each point of your data. When icons and texts would
cover each other or the names of the style, the map hides some of them.

## Draw an icon with a name

**Map Jr**

```js [Map Jr]
import {createMap, points} from '@map-jr/map-jr-gl';

const places = [
  {name: 'City Hall', kind: 'civic', lngLat: [-74.006, 40.7128]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.017, 40.7033]},
];
const star = `<svg viewBox="0 0 24 24">
  <path
    fill="#d6453d"
    d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.7 5.7 21.5l1.6-7.2L2 9.6 9 9z"
  />
</svg>`;

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.01, 40.709], zoom: 13},
  images: {star},
  data: {places: points(places, {lngLat: place => place.lngLat})},
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': 'star',
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 13,
        'text-anchor': 'left',
        'text-offset': [1, 0],
      },
      paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
    },
  ],
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const places = [
  {name: 'City Hall', kind: 'civic', lngLat: [-74.006, 40.7128]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.017, 40.7033]},
];
const star = `<svg viewBox="0 0 24 24">
  <path
    fill="#d6453d"
    d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.7 5.7 21.5l1.6-7.2L2 9.6 9 9z"
  />
</svg>`;
const data = {
  type: 'FeatureCollection',
  features: places.map(({name, kind, lngLat}) => ({
    type: 'Feature',
    properties: {name, kind},
    geometry: {type: 'Point', coordinates: lngLat},
  })),
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.01, 40.709],
  zoom: 13,
});

map.on('load', () => {
  map.addImage('star', star);
  map.addSource('places', {type: 'geojson', data});
  map.addLayer({
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'star',
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 13,
      'text-anchor': 'left',
      'text-offset': [1, 0],
    },
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  });
});
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const places = [
  {name: 'City Hall', kind: 'civic', lngLat: [-74.006, 40.7128]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.017, 40.7033]},
];
const star = `<svg viewBox="0 0 24 24">
  <path
    fill="#d6453d"
    d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.7 5.7 21.5l1.6-7.2L2 9.6 9 9z"
  />
</svg>`;

const data = {places: points(places, {lngLat: place => place.lngLat})};
const layers = [
  {
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'star',
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 13,
      'text-anchor': 'left',
      'text-offset': [1, 0],
    },
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  },
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.01, 40.709], zoom: 13}"
      :images="{star}"
      :data="data"
      :layers="layers"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const places = [
  {name: 'City Hall', kind: 'civic', lngLat: [-74.006, 40.7128]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.017, 40.7033]},
];
const star = `<svg viewBox="0 0 24 24">
  <path
    fill="#d6453d"
    d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.7 5.7 21.5l1.6-7.2L2 9.6 9 9z"
  />
</svg>`;

const images = {star};
const data = {places: points(places, {lngLat: place => place.lngLat})};
const layers = [
  {
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': 'star',
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 13,
      'text-anchor': 'left',
      'text-offset': [1, 0],
    },
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  },
];

export default function Places() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.01, 40.709], zoom: 13}}
        images={images}
        data={data}
        layers={layers}
      />
    </div>
  );
}
```

`star` is an image that you give to the map, here an SVG string. The `viewBox` of the SVG sets the size of the icon, 24 by 24
pixels. `icon-image` is the name of the image. Your image replaces an image of the style that has the same name, so choose a
name that the style does not use.

`text-field` is the text, which comes from the field `name` of each place. `text-anchor: 'left'` puts the left side of the
text at the point, and `text-offset` moves the text to the right, past the icon. The offset counts in letter heights, not in
pixels. The white halo keeps the text readable on top of roads.

## Choose the icon from the data

Add a second image with the name `tree` next to `star`. An expression can then choose the image for each place:

```js
const layout = {
  'icon-image': ['match', ['get', 'kind'], 'park', 'tree', 'star'],
};
```

A place of the kind `park` has the icon `tree`, and every other place has the icon `star`.

To draw one icon in many colors, use a single SVG with a placeholder for the color. See
[Color each marker](markers-and-popups.md#color-each-marker) to do this.

## Use your own font

`text-font` names the font of a text. To use a web font, connect this name to a font file with `fonts`:

**Map Jr**

```js uses=map [Map Jr]
map.patch({
  fonts: {
    'Inter Semibold':
      'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-600-normal.woff2',
  },
});
```

**MapLibre**

```js uses=map [MapLibre]
map.addFonts({
  'Inter Semibold':
    'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-600-normal.woff2',
});
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';

const fonts = {
  'Inter Semibold':
    'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-600-normal.woff2',
};
</script>

<template>
  <MapJr :fonts="fonts" />
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';

const fonts = {
  'Inter Semibold':
    'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.0.18/files/inter-latin-600-normal.woff2',
};

function Places() {
  return <MapJr fonts={fonts} />;
}
```

Then use the name in the layer:

```js
const layout = {
  'text-field': ['get', 'name'],
  'text-font': ['Inter Semibold'],
};
```

The name can end with a weight and a style, such as `Semibold`, `Bold` or `Bold Italic`. To change the font
of the streets and cities too, use the font names of the map style in `fonts`. For example, `openfreemap-positron.json` uses the
name `Noto Sans Regular`. See
[`fonts`](../reference/description.md#fonts) to use a font that has several files.

## Use the icons of a sprite

A sprite is one picture that contains many icons, and many icon sets are published in this form. Add the sprite with a name
of your choice:

**Map Jr**

```js uses=map [Map Jr]
map.patch({
  sprite: [
    {
      id: 'maki',
      url: 'https://demotiles.maplibre.org/styles/osm-bright-gl-style/sprite',
    },
  ],
});
```

**MapLibre**

```js uses=map [MapLibre]
map.addSprite(
  'maki',
  'https://demotiles.maplibre.org/styles/osm-bright-gl-style/sprite',
);
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';

const sprite = [
  {
    id: 'maki',
    url: 'https://demotiles.maplibre.org/styles/osm-bright-gl-style/sprite',
  },
];
</script>

<template>
  <MapJr :sprite="sprite" />
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';

const sprite = [
  {
    id: 'maki',
    url: 'https://demotiles.maplibre.org/styles/osm-bright-gl-style/sprite',
  },
];

function Places() {
  return <MapJr sprite={sprite} />;
}
```

An icon of the sprite has the name of the sprite in front of its own name:

```js
const layout = {'icon-image': 'maki:rail_metro_11'};
```

The names of the icons are in the file `sprite.json` next to the picture. The `url` has no file extension, because the map
loads both files.

## Fill an area with a pattern

A `fill` layer can repeat an image over an area, for example to mark a zone that is closed:

```js
const stripes = `<svg viewBox="0 0 12 12">
  <path stroke="#d6453d" stroke-width="2" d="M-3 9L9-3M0 12L12 0M3 15L15 3" />
</svg>`;
const closedZone = {
  id: 'zone',
  type: 'fill',
  source: 'zone',
  paint: {'fill-pattern': 'stripes'},
};
```

Add `stripes` to `images`, next to `star`. With the MapLibre compat entry, call `map.addImage('stripes', stripes)`. The
source `zone` contains the area as a polygon. To draw a pattern along a line, use `line-pattern`.

## Example: places in the color of their kind

Each place has a pin with its name. The pin is green for a park and red for every other place. The pin is one SVG image with
`{{color}}` in the place of its color, and the `params` of `icon-image` set this color from the `kind`. To give another kind its
own color, add the kind and the color to `match`.

With the MapLibre compat entry, each color is an image of its own, because `params` is not part of the MapLibre API. To
add a color there, add another image, and add the kind and the name of the image to `match`.

<!-- example:images:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';
const places = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {name: 'City Hall', kind: 'civic'},
      geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
    },
    {
      type: 'Feature',
      properties: {name: 'Washington Square', kind: 'park'},
      geometry: {type: 'Point', coordinates: [-73.9973, 40.7308]},
    },
    {
      type: 'Feature',
      properties: {name: 'Battery Park', kind: 'park'},
      geometry: {type: 'Point', coordinates: [-74.017, 40.7033]},
    },
    {
      type: 'Feature',
      properties: {name: 'Brooklyn Bridge', kind: 'civic'},
      geometry: {type: 'Point', coordinates: [-73.9969, 40.7061]},
    },
  ],
};

const map = createMap(document.getElementById('map'), {
  style,
  initialView: {center: [-74.006, 40.7175], zoom: 12.7},
  attribution: {compact: true},
  images: {pin},
  sources: {places: {type: 'geojson', data: places}},
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': [
          'image',
          'pin',
          {
            params: {
              color: ['match', ['get', 'kind'], 'park', '#2e9d5b', '#d6453d'],
            },
          },
        ],
        'icon-anchor': 'bottom',
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 13,
        'text-anchor': 'left',
        'text-offset': [0.9, -1.1],
      },
      paint: {
        'text-color': '#222',
        'text-halo-color': '#fff',
        'text-halo-width': 1.5,
      },
    },
  ],
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="#d6453d" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';
const parkPin = pin.replace('#d6453d', '#2e9d5b');
const places = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {name: 'City Hall', kind: 'civic'},
      geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
    },
    {
      type: 'Feature',
      properties: {name: 'Washington Square', kind: 'park'},
      geometry: {type: 'Point', coordinates: [-73.9973, 40.7308]},
    },
    {
      type: 'Feature',
      properties: {name: 'Battery Park', kind: 'park'},
      geometry: {type: 'Point', coordinates: [-74.017, 40.7033]},
    },
    {
      type: 'Feature',
      properties: {name: 'Brooklyn Bridge', kind: 'civic'},
      geometry: {type: 'Point', coordinates: [-73.9969, 40.7061]},
    },
  ],
};

const map = new Map({
  container: 'map',
  style,
  center: [-74.006, 40.7175],
  zoom: 12.7,
  attributionControl: {compact: true},
});
map.on('load', () => {
  map.addImage('pin', pin);
  map.addImage('pin-park', parkPin);
  map.addSource('places', {type: 'geojson', data: places});
  map.addLayer({
    id: 'places',
    type: 'symbol',
    source: 'places',
    layout: {
      'icon-image': ['match', ['get', 'kind'], 'park', 'pin-park', 'pin'],
      'icon-anchor': 'bottom',
      'text-field': ['get', 'name'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 13,
      'text-anchor': 'left',
      'text-offset': [0.9, -1.1],
    },
    paint: {
      'text-color': '#222',
      'text-halo-color': '#fff',
      'text-halo-width': 1.5,
    },
  });
});
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';
const places = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {name: 'City Hall', kind: 'civic'},
      geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
    },
    {
      type: 'Feature',
      properties: {name: 'Washington Square', kind: 'park'},
      geometry: {type: 'Point', coordinates: [-73.9973, 40.7308]},
    },
    {
      type: 'Feature',
      properties: {name: 'Battery Park', kind: 'park'},
      geometry: {type: 'Point', coordinates: [-74.017, 40.7033]},
    },
    {
      type: 'Feature',
      properties: {name: 'Brooklyn Bridge', kind: 'civic'},
      geometry: {type: 'Point', coordinates: [-73.9969, 40.7061]},
    },
  ],
};
const additions = {
  sources: {places: {type: 'geojson', data: places}},
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': [
          'image',
          'pin',
          {
            params: {
              color: ['match', ['get', 'kind'], 'park', '#2e9d5b', '#d6453d'],
            },
          },
        ],
        'icon-anchor': 'bottom',
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 13,
        'text-anchor': 'left',
        'text-offset': [0.9, -1.1],
      },
      paint: {
        'text-color': '#222',
        'text-halo-color': '#fff',
        'text-halo-width': 1.5,
      },
    },
  ],
};
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-74.006, 40.7175], zoom: 12.7}"
    :attribution="{compact: true}"
    :images="{pin}"
    v-bind="additions"
  />
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const pin =
  '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';
const images = {pin};
const places = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {name: 'City Hall', kind: 'civic'},
      geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
    },
    {
      type: 'Feature',
      properties: {name: 'Washington Square', kind: 'park'},
      geometry: {type: 'Point', coordinates: [-73.9973, 40.7308]},
    },
    {
      type: 'Feature',
      properties: {name: 'Battery Park', kind: 'park'},
      geometry: {type: 'Point', coordinates: [-74.017, 40.7033]},
    },
    {
      type: 'Feature',
      properties: {name: 'Brooklyn Bridge', kind: 'civic'},
      geometry: {type: 'Point', coordinates: [-73.9969, 40.7061]},
    },
  ],
};
const additions = {
  sources: {places: {type: 'geojson', data: places}},
  layers: [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': [
          'image',
          'pin',
          {
            params: {
              color: ['match', ['get', 'kind'], 'park', '#2e9d5b', '#d6453d'],
            },
          },
        ],
        'icon-anchor': 'bottom',
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 13,
        'text-anchor': 'left',
        'text-offset': [0.9, -1.1],
      },
      paint: {
        'text-color': '#222',
        'text-halo-color': '#fff',
        'text-halo-width': 1.5,
      },
    },
  ],
};

export default function Images() {
  return (
    <MapJr
      mapStyle={style}
      initialView={{center: [-74.006, 40.7175], zoom: 12.7}}
      attribution={{compact: true}}
      images={images}
      {...additions}
    />
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const pin =
    '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';
  const places = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {name: 'City Hall', kind: 'civic'},
        geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
      },
      {
        type: 'Feature',
        properties: {name: 'Washington Square', kind: 'park'},
        geometry: {type: 'Point', coordinates: [-73.9973, 40.7308]},
      },
      {
        type: 'Feature',
        properties: {name: 'Battery Park', kind: 'park'},
        geometry: {type: 'Point', coordinates: [-74.017, 40.7033]},
      },
      {
        type: 'Feature',
        properties: {name: 'Brooklyn Bridge', kind: 'civic'},
        geometry: {type: 'Point', coordinates: [-73.9969, 40.7061]},
      },
    ],
  };

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.006, 40.7175], zoom: 12.7},
    attribution: {compact: true},
    images: {pin},
    sources: {places: {type: 'geojson', data: places}},
    layers: [
      {
        id: 'places',
        type: 'symbol',
        source: 'places',
        layout: {
          'icon-image': [
            'image',
            'pin',
            {
              params: {
                color: ['match', ['get', 'kind'], 'park', '#2e9d5b', '#d6453d'],
              },
            },
          ],
          'icon-anchor': 'bottom',
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 13,
          'text-anchor': 'left',
          'text-offset': [0.9, -1.1],
        },
        paint: {
          'text-color': '#222',
          'text-halo-color': '#fff',
          'text-halo-width': 1.5,
        },
      },
    ],
  };
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>SVG images for symbol layers, with a label beside each</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.006,40.7175"
  zoom="12.7"
  style="height: 500px"
></map-jr>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const pin =
    '<svg viewBox="0 0 24 31"><path d="M12 30C12 30 2 19 2 11.5a10 10 0 1 1 20 0C22 19 12 30 12 30z" fill="{{color}}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="11.5" r="4" fill="#fff"/></svg>';
  const places = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {name: 'City Hall', kind: 'civic'},
        geometry: {type: 'Point', coordinates: [-74.006, 40.7128]},
      },
      {
        type: 'Feature',
        properties: {name: 'Washington Square', kind: 'park'},
        geometry: {type: 'Point', coordinates: [-73.9973, 40.7308]},
      },
      {
        type: 'Feature',
        properties: {name: 'Battery Park', kind: 'park'},
        geometry: {type: 'Point', coordinates: [-74.017, 40.7033]},
      },
      {
        type: 'Feature',
        properties: {name: 'Brooklyn Bridge', kind: 'civic'},
        geometry: {type: 'Point', coordinates: [-73.9969, 40.7061]},
      },
    ],
  };

  const map = document.getElementById('map');
  map.attribution = {compact: true};
  map.images = {pin};
  map.sources = {places: {type: 'geojson', data: places}};
  map.layers = [
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      layout: {
        'icon-image': [
          'image',
          'pin',
          {
            params: {
              color: ['match', ['get', 'kind'], 'park', '#2e9d5b', '#d6453d'],
            },
          },
        ],
        'icon-anchor': 'bottom',
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 13,
        'text-anchor': 'left',
        'text-offset': [0.9, -1.1],
      },
      paint: {
        'text-color': '#222',
        'text-halo-color': '#fff',
        'text-halo-width': 1.5,
      },
    },
  ];
</script>
```
<!-- example:images:end -->

## See also

- [Markers and popups](markers-and-popups.md), to open a popup when people click an icon
- [Draw road shields](../recipes/shields.md), to create an icon at the moment when the map needs it
- [`images`](../reference/description.md#images), for the other kinds of images
