# Show a polar map

The usual projection of web maps, Mercator, cannot show the poles. A polar map needs another projection, and tiles that were
made for it. This map of the Arctic uses the projection EPSG:3413 and satellite images from NASA. The library
[proj4](https://github.com/proj4js/proj4js) calculates the projection.

```sh
npm install proj4
```

<!-- example:polar-map:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import proj4 from 'proj4';
import {addProjection, createMap} from '@map-jr/map-jr-gl';
import {navigation} from '@map-jr/map-jr-gl/controls';

// Register the projection before the first map that uses it.
addProjection({
  name: 'EPSG:3413',
  projection: proj4(
    'EPSG:4326',
    '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +datum=WGS84 +units=m',
  ),
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});

const style = {
  version: 8,
  projection: {type: 'EPSG:3413'},
  sources: {
    'blue-marble': {
      type: 'raster',
      tiles: [
        'https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3413&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&LAYERS=BlueMarble_ShadedRelief_Bathymetry',
      ],
      tileSize: 512,
      maxzoom: 6,
      attribution: 'Imagery: NASA GIBS',
    },
  },
  layers: [{id: 'blue-marble', type: 'raster', source: 'blue-marble'}],
};

const map = createMap('map', {
  style,
  initialView: {center: [-40, 78], zoom: 1.2},
  controls: [navigation()],
  attribution: {compact: true},
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import proj4 from 'proj4';
import {
  Map,
  NavigationControl,
  addProjection,
} from '@map-jr/map-jr-gl/maplibre-compat';

// Register the projection before the first map that uses it.
addProjection({
  name: 'EPSG:3413',
  projection: proj4(
    'EPSG:4326',
    '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +datum=WGS84 +units=m',
  ),
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});

const style = {
  version: 8,
  projection: {type: 'EPSG:3413'},
  sources: {
    'blue-marble': {
      type: 'raster',
      tiles: [
        'https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3413&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&LAYERS=BlueMarble_ShadedRelief_Bathymetry',
      ],
      tileSize: 512,
      maxzoom: 6,
      attribution: 'Imagery: NASA GIBS',
    },
  },
  layers: [{id: 'blue-marble', type: 'raster', source: 'blue-marble'}],
};

const map = new Map({
  container: 'map',
  style,
  center: [-40, 78],
  zoom: 1.2,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
```

**Vue**

```vue [Vue]
<script>
import proj4 from 'proj4';
import {addProjection} from '@map-jr/map-jr-gl';

// Register the projection before the first map that uses it.
addProjection({
  name: 'EPSG:3413',
  projection: proj4(
    'EPSG:4326',
    '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +datum=WGS84 +units=m',
  ),
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});
</script>

<script setup>
// The map fills its parent element, so give the parent a height.
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = {
  version: 8,
  projection: {type: 'EPSG:3413'},
  sources: {
    'blue-marble': {
      type: 'raster',
      tiles: [
        'https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3413&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&LAYERS=BlueMarble_ShadedRelief_Bathymetry',
      ],
      tileSize: 512,
      maxzoom: 6,
      attribution: 'Imagery: NASA GIBS',
    },
  },
  layers: [{id: 'blue-marble', type: 'raster', source: 'blue-marble'}],
};
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-40, 78], zoom: 1.2}"
    :controls="[navigation()]"
    :attribution="{compact: true}"
  />
</template>
```

**Nuxt**

```vue [Nuxt]
<script>
import proj4 from 'proj4';
import {addProjection} from '@map-jr/map-jr-gl';

// Register the projection before the first map that uses it.
addProjection({
  name: 'EPSG:3413',
  projection: proj4(
    'EPSG:4326',
    '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +datum=WGS84 +units=m',
  ),
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});
</script>

<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.

const style = {
  version: 8,
  projection: {type: 'EPSG:3413'},
  sources: {
    'blue-marble': {
      type: 'raster',
      tiles: [
        'https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3413&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&LAYERS=BlueMarble_ShadedRelief_Bathymetry',
      ],
      tileSize: 512,
      maxzoom: 6,
      attribution: 'Imagery: NASA GIBS',
    },
  },
  layers: [{id: 'blue-marble', type: 'raster', source: 'blue-marble'}],
};
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-40, 78], zoom: 1.2}"
    :controls="[navigationControl()]"
    :attribution="{compact: true}"
  />
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import proj4 from 'proj4';
import {addProjection} from '@map-jr/map-jr-gl';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

// Register the projection before the first map that uses it.
addProjection({
  name: 'EPSG:3413',
  projection: proj4(
    'EPSG:4326',
    '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +datum=WGS84 +units=m',
  ),
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});

const style = {
  version: 8,
  projection: {type: 'EPSG:3413'},
  sources: {
    'blue-marble': {
      type: 'raster',
      tiles: [
        'https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3413&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&LAYERS=BlueMarble_ShadedRelief_Bathymetry',
      ],
      tileSize: 512,
      maxzoom: 6,
      attribution: 'Imagery: NASA GIBS',
    },
  },
  layers: [{id: 'blue-marble', type: 'raster', source: 'blue-marble'}],
};
const initialView = {center: [-40, 78], zoom: 1.2};
const controls = [navigation()];

export default function PolarMap() {
  return (
    <MapJr
      mapStyle={style}
      initialView={initialView}
      controls={controls}
      attribution={{compact: true}}
    />
  );
}
```

**Svelte**

```svelte [Svelte]
<script module>
  import proj4 from 'proj4';
  import {addProjection} from '@map-jr/map-jr-gl';

  // Register the projection before the first map that uses it.
  addProjection({
    name: 'EPSG:3413',
    projection: proj4(
      'EPSG:4326',
      '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +datum=WGS84 +units=m',
    ),
    tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
  });
</script>

<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  const style = {
    version: 8,
    projection: {type: 'EPSG:3413'},
    sources: {
      'blue-marble': {
        type: 'raster',
        tiles: [
          'https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3413&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&LAYERS=BlueMarble_ShadedRelief_Bathymetry',
        ],
        tileSize: 512,
        maxzoom: 6,
        attribution: 'Imagery: NASA GIBS',
      },
    },
    layers: [{id: 'blue-marble', type: 'raster', source: 'blue-marble'}],
  };

  const description = {
    style,
    initialView: {center: [-40, 78], zoom: 1.2},
    controls: [navigation()],
    attribution: {compact: true},
  };
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Show a polar map</title>
<map-jr id="map" center="-40,78" zoom="1.2" style="height: 500px"></map-jr>
<script type="module">
  import proj4 from 'proj4';
  import {addProjection} from '@map-jr/map-jr-gl';
  import '@map-jr/map-jr-gl/element';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  // Register the projection
  // before the first map that
  // uses it.
  addProjection({
    name: 'EPSG:3413',
    projection: proj4(
      'EPSG:4326',
      '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +datum=WGS84 +units=m',
    ),
    tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
  });

  const map = document.getElementById('map');
  map.mapStyle = {
    version: 8,
    projection: {type: 'EPSG:3413'},
    sources: {
      'blue-marble': {
        type: 'raster',
        tiles: [
          'https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3413&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&LAYERS=BlueMarble_ShadedRelief_Bathymetry',
        ],
        tileSize: 512,
        maxzoom: 6,
        attribution: 'Imagery: NASA GIBS',
      },
    },
    layers: [{id: 'blue-marble', type: 'raster', source: 'blue-marble'}],
  };
  map.controls = [navigation()];
  map.attribution = {compact: true};
</script>
```
<!-- example:polar-map:end -->

Positions stay longitude and latitude, so markers, clicks and `moveTo` work as on any other map.

## Use another projection

The map does not convert tiles, so the tiles must be in the projection that you want to show. Pass these values to
`addProjection`:

- `name` is the name that the style uses in `projection`. It must contain a colon.
- `projection` is the result of `proj4`. See [epsg.io](https://epsg.io/) to find the definition of a projection.
- `tileMatrixSet` describes the grid of the tiles. `origin` is the top-left corner of the first tile and `extentAtZoom0` is
  its width, both in the units of the projection. The documentation of the tile server has these values.

NASA offers its images as a WMS service, which has no tile addresses. In the URL of a WMS service, the map replaces
`{bbox}` with the corners of each tile.

A map with its own projection cannot show 3D terrain. To draw GeoJSON data on it, see
[`importScriptInWorkers`](../reference/exports.md#importscriptinworkers).
