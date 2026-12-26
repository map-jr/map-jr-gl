# Show a map in a national grid

Many countries publish their official maps in a grid of their own. A click on this map of the Netherlands shows the
coordinates of the Dutch grid. The tiles of the land registry use the same grid, and the library
[proj4](https://github.com/proj4js/proj4js) converts the positions.

```sh
npm install proj4
```

<!-- example:national-grid:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import proj4 from 'proj4';
import {addProjection, createMap} from '@map-jr/map-jr-gl';

// The Dutch national grid, RD New. `toGrid.forward` turns a longitude and a
// latitude into meters of the grid.
const toGrid = proj4(
  'EPSG:4326',
  '+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m',
);
addProjection({
  name: 'EPSG:28992',
  projection: toGrid,
  tileMatrixSet: {origin: [-285401.92, 903401.92], extentAtZoom0: 880803.84},
});

const style = {
  version: 8,
  projection: {type: 'EPSG:28992'},
  sources: {
    netherlands: {
      type: 'raster',
      tiles: [
        'https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:28992/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 14,
      attribution: '© <a href="https://www.kadaster.nl/">Kadaster</a>',
    },
  },
  layers: [{id: 'netherlands', type: 'raster', source: 'netherlands'}],
};

const gridText = lngLat => {
  const [x, y] = toGrid.forward(lngLat);
  return `x ${x.toFixed()}, y ${y.toFixed()}`;
};

const readout = document.createElement('p');
readout.textContent = 'Click the map to read the coordinates of the grid.';
const map = createMap('map', {
  style,
  initialView: {center: [4.8835, 52.3745], zoom: 9},
  attribution: {compact: true},
  onClick: event => {
    readout.textContent = gridText(event.lngLat);
  },
});
map.container.after(readout);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import proj4 from 'proj4';
import {addProjection, Map} from '@map-jr/map-jr-gl/maplibre-compat';

// The Dutch national grid, RD New. `toGrid.forward` turns a longitude and a
// latitude into meters of the grid.
const toGrid = proj4(
  'EPSG:4326',
  '+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m',
);
addProjection({
  name: 'EPSG:28992',
  projection: toGrid,
  tileMatrixSet: {origin: [-285401.92, 903401.92], extentAtZoom0: 880803.84},
});

const style = {
  version: 8,
  projection: {type: 'EPSG:28992'},
  sources: {
    netherlands: {
      type: 'raster',
      tiles: [
        'https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:28992/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 14,
      attribution: '© <a href="https://www.kadaster.nl/">Kadaster</a>',
    },
  },
  layers: [{id: 'netherlands', type: 'raster', source: 'netherlands'}],
};

const gridText = lngLat => {
  const [x, y] = toGrid.forward(lngLat);
  return `x ${x.toFixed()}, y ${y.toFixed()}`;
};

const map = new Map({
  container: 'map',
  style,
  center: [4.8835, 52.3745],
  zoom: 9,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
readout.textContent = 'Click the map to read the coordinates of the grid.';
map.getContainer().after(readout);
map.on('click', event => {
  readout.textContent = gridText(event.lngLat.toArray());
});
```

**Vue**

```vue [Vue]
<script>
import proj4 from 'proj4';
import {addProjection} from '@map-jr/map-jr-gl';

// The Dutch national grid, RD New. `toGrid.forward` turns a longitude and a
// latitude into meters of the grid.
const toGrid = proj4(
  'EPSG:4326',
  '+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m',
);
addProjection({
  name: 'EPSG:28992',
  projection: toGrid,
  tileMatrixSet: {origin: [-285401.92, 903401.92], extentAtZoom0: 880803.84},
});
</script>

<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = {
  version: 8,
  projection: {type: 'EPSG:28992'},
  sources: {
    netherlands: {
      type: 'raster',
      tiles: [
        'https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:28992/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 14,
      attribution: '© <a href="https://www.kadaster.nl/">Kadaster</a>',
    },
  },
  layers: [{id: 'netherlands', type: 'raster', source: 'netherlands'}],
};

const gridText = lngLat => {
  const [x, y] = toGrid.forward(lngLat);
  return `x ${x.toFixed()}, y ${y.toFixed()}`;
};

const readout = ref('Click the map to read the coordinates of the grid.');
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [4.8835, 52.3745], zoom: 9}"
      :attribution="{compact: true}"
      @click="readout = gridText($event.lngLat)"
    />
  </div>
  <p>{{ readout }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script>
import proj4 from 'proj4';
import {addProjection} from '@map-jr/map-jr-gl';

// The Dutch national grid, RD New. `toGrid.forward` turns a longitude and a
// latitude into meters of the grid.
const toGrid = proj4(
  'EPSG:4326',
  '+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m',
);
addProjection({
  name: 'EPSG:28992',
  projection: toGrid,
  tileMatrixSet: {origin: [-285401.92, 903401.92], extentAtZoom0: 880803.84},
});
</script>

<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'].
const style = {
  version: 8,
  projection: {type: 'EPSG:28992'},
  sources: {
    netherlands: {
      type: 'raster',
      tiles: [
        'https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:28992/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 14,
      attribution: '© <a href="https://www.kadaster.nl/">Kadaster</a>',
    },
  },
  layers: [{id: 'netherlands', type: 'raster', source: 'netherlands'}],
};

const gridText = lngLat => {
  const [x, y] = toGrid.forward(lngLat);
  return `x ${x.toFixed()}, y ${y.toFixed()}`;
};

const readout = ref('Click the map to read the coordinates of the grid.');
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [4.8835, 52.3745], zoom: 9}"
      :attribution="{compact: true}"
      @click="readout = gridText($event.lngLat)"
    />
  </div>
  <p>{{ readout }}</p>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import proj4 from 'proj4';
import {addProjection} from '@map-jr/map-jr-gl';
import {MapJr} from '@map-jr/map-jr-gl/react';

// The Dutch national grid, RD New. `toGrid.forward` turns a longitude and a
// latitude into meters of the grid.
const toGrid = proj4(
  'EPSG:4326',
  '+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m',
);
addProjection({
  name: 'EPSG:28992',
  projection: toGrid,
  tileMatrixSet: {origin: [-285401.92, 903401.92], extentAtZoom0: 880803.84},
});

const style = {
  version: 8,
  projection: {type: 'EPSG:28992'},
  sources: {
    netherlands: {
      type: 'raster',
      tiles: [
        'https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:28992/{z}/{x}/{y}.png',
      ],
      tileSize: 256,
      maxzoom: 14,
      attribution: '© <a href="https://www.kadaster.nl/">Kadaster</a>',
    },
  },
  layers: [{id: 'netherlands', type: 'raster', source: 'netherlands'}],
};

const gridText = lngLat => {
  const [x, y] = toGrid.forward(lngLat);
  return `x ${x.toFixed()}, y ${y.toFixed()}`;
};

export default function NationalGrid() {
  const [readout, setReadout] = useState(
    'Click the map to read the coordinates of the grid.',
  );
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          initialView={{center: [4.8835, 52.3745], zoom: 9}}
          attribution={{compact: true}}
          onClick={event => setReadout(gridText(event.lngLat))}
        />
      </div>
      <p>{readout}</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import proj4 from 'proj4';
  import {addProjection} from '@map-jr/map-jr-gl';
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  // The Dutch national grid, RD New. `toGrid.forward` turns a longitude and a
  // latitude into meters of the grid.
  const toGrid = proj4(
    'EPSG:4326',
    '+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m',
  );
  addProjection({
    name: 'EPSG:28992',
    projection: toGrid,
    tileMatrixSet: {origin: [-285401.92, 903401.92], extentAtZoom0: 880803.84},
  });

  const style = {
    version: 8,
    projection: {type: 'EPSG:28992'},
    sources: {
      netherlands: {
        type: 'raster',
        tiles: [
          'https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:28992/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 14,
        attribution: '© <a href="https://www.kadaster.nl/">Kadaster</a>',
      },
    },
    layers: [{id: 'netherlands', type: 'raster', source: 'netherlands'}],
  };

  const gridText = lngLat => {
    const [x, y] = toGrid.forward(lngLat);
    return `x ${x.toFixed()}, y ${y.toFixed()}`;
  };

  let readout = $state('Click the map to read the coordinates of the grid.');
  const description = {
    style,
    initialView: {center: [4.8835, 52.3745], zoom: 9},
    attribution: {compact: true},
    onClick: event => {
      readout = gridText(event.lngLat);
    },
  };
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
<p>{readout}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Show a map in a national grid</title>
<map-jr
  id="map"
  center="4.8835,52.3745"
  zoom="9"
  attribution-compact
  style="height: 500px"
></map-jr>
<p id="readout">Click the map to read the coordinates of the grid.</p>
<script type="module">
  import proj4 from 'proj4';
  import {addProjection} from '@map-jr/map-jr-gl';
  import '@map-jr/map-jr-gl/element';

  // The Dutch national grid, RD
  // New. `toGrid.forward` turns a
  // longitude and a latitude into
  // meters of the grid.
  const toGrid = proj4(
    'EPSG:4326',
    '+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m',
  );
  addProjection({
    name: 'EPSG:28992',
    projection: toGrid,
    tileMatrixSet: {origin: [-285401.92, 903401.92], extentAtZoom0: 880803.84},
  });

  const style = {
    version: 8,
    projection: {type: 'EPSG:28992'},
    sources: {
      netherlands: {
        type: 'raster',
        tiles: [
          'https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:28992/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 14,
        attribution: '© <a href="https://www.kadaster.nl/">Kadaster</a>',
      },
    },
    layers: [{id: 'netherlands', type: 'raster', source: 'netherlands'}],
  };

  const gridText = lngLat => {
    const [x, y] = toGrid.forward(lngLat);
    return `x ${x.toFixed()}, y ${y.toFixed()}`;
  };

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  map.mapStyle = style;
  map.addEventListener('map-click', event => {
    readout.textContent = gridText(event.detail.lngLat);
  });
</script>
```
<!-- example:national-grid:end -->

Your code still uses longitude and latitude, as on any other map. `toGrid.forward` converts a position to the grid, and
`toGrid.inverse` converts it back.

## Use the grid of another country

Replace the tiles, the name of the projection and the three values that describe the grid:

- The definition for `proj4` is at [epsg.io](https://epsg.io/). Search for the grid, and copy the text under PROJ.4.
- `origin` is the top-left corner of the tiles, in the units of the grid. The description of a WMTS service calls it
  `TopLeftCorner`.
- `extentAtZoom0` is the width of the only tile at level 0, in the units of the grid.

Each zoom level of the tiles must be twice as detailed as the one before. If the levels of a service have other steps,
use its WMS service instead, as in [Show a polar map](polar-map.md).

## See also

- [`addProjection`](../reference/exports.md#addprojection), to find every option
- [Show the world in Equal Earth](equal-earth.md), to use a projection that needs no tiles of its own
