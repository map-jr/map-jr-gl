# Show a polar map with addProjection

This example shows the Arctic in the projection EPSG:3413 (NSIDC Sea Ice Polar Stereographic North) with the Blue Marble
layer of NASA GIBS. `addProjection` registers the projection, and the style names it.

<!-- example:polar-map:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The map shows the Arctic in EPSG:3413 with a raster layer of
// NASA GIBS.
import {addProjection, createMap} from '@map-jr/map-jr-gl';
import {navigation} from '@map-jr/map-jr-gl/controls';

// The converter between lng/lat and EPSG:3413 (NSIDC Sea Ice Polar
// Stereographic North, in meters): polar stereographic on the WGS 84 ellipsoid.
// With the library proj4, `proj4('EPSG:4326', definition)` has the same
// `forward` and `inverse`.
const A = 6378137,
  E = Math.sqrt(0.00669437999014),
  rad = Math.PI / 180;
const t = lat => {
  const s = E * Math.sin(lat);
  return Math.tan(Math.PI / 4 - lat / 2) / ((1 - s) / (1 + s)) ** (E / 2);
};
// ρ = K * t(lat), with the true scale at latitude 70 (lat_ts) and the central
// meridian at -45.
const K =
  (A * Math.cos(70 * rad)) /
  Math.sqrt(1 - (E * Math.sin(70 * rad)) ** 2) /
  t(70 * rad);
const e2 = E * E,
  e4 = e2 * e2,
  e6 = e4 * e2,
  e8 = e4 * e4;
const epsg3413 = {
  forward: ([lng, lat]) => {
    const r = K * t(lat * rad),
      d = (lng + 45) * rad;
    return [r * Math.sin(d), -r * Math.cos(d)];
  },
  inverse: ([x, y]) => {
    const chi = Math.PI / 2 - 2 * Math.atan(Math.hypot(x, y) / K);
    const lat =
      chi +
      (e2 / 2 + (5 * e4) / 24 + e6 / 12 + (13 * e8) / 360) * Math.sin(2 * chi) +
      ((7 * e4) / 48 + (29 * e6) / 240 + (811 * e8) / 11520) *
        Math.sin(4 * chi) +
      ((7 * e6) / 120 + (81 * e8) / 1120) * Math.sin(6 * chi) +
      ((4279 * e8) / 161280) * Math.sin(8 * chi);
    return [((-45 + Math.atan2(x, -y) / rad + 540) % 360) - 180, lat / rad];
  },
};

// Register the projection before the first map that names it. The map draws
// tiles of this tile grid and does not project them again: the origin is the
// top-left corner of tile 0/0/0, and the width is its width in meters.
addProjection({
  name: 'EPSG:3413',
  projection: epsg3413,
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});

// NASA GIBS answers a WMS request for each tile. The token {bbox} becomes the
// edges of the tile in meters of EPSG:3413.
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

// The center is lng/lat, as on any other map.
const map = createMap('map', {
  style,
  initialView: {center: [-40, 78], zoom: 1.2},
  controls: [navigation()],
  attribution: {compact: true},
});
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The map shows the Arctic in EPSG:3413 with a raster layer of
// NASA GIBS.
import {
  Map,
  NavigationControl,
  addProjection,
} from '@map-jr/map-jr-gl/maplibre-compat';

// The converter between lng/lat and EPSG:3413 (NSIDC Sea Ice Polar
// Stereographic North, in meters): polar stereographic on the WGS 84 ellipsoid.
// With the library proj4, `proj4('EPSG:4326', definition)` has the same
// `forward` and `inverse`.
const A = 6378137,
  E = Math.sqrt(0.00669437999014),
  rad = Math.PI / 180;
const t = lat => {
  const s = E * Math.sin(lat);
  return Math.tan(Math.PI / 4 - lat / 2) / ((1 - s) / (1 + s)) ** (E / 2);
};
// ρ = K * t(lat), with the true scale at latitude 70 (lat_ts) and the central
// meridian at -45.
const K =
  (A * Math.cos(70 * rad)) /
  Math.sqrt(1 - (E * Math.sin(70 * rad)) ** 2) /
  t(70 * rad);
const e2 = E * E,
  e4 = e2 * e2,
  e6 = e4 * e2,
  e8 = e4 * e4;
const epsg3413 = {
  forward: ([lng, lat]) => {
    const r = K * t(lat * rad),
      d = (lng + 45) * rad;
    return [r * Math.sin(d), -r * Math.cos(d)];
  },
  inverse: ([x, y]) => {
    const chi = Math.PI / 2 - 2 * Math.atan(Math.hypot(x, y) / K);
    const lat =
      chi +
      (e2 / 2 + (5 * e4) / 24 + e6 / 12 + (13 * e8) / 360) * Math.sin(2 * chi) +
      ((7 * e4) / 48 + (29 * e6) / 240 + (811 * e8) / 11520) *
        Math.sin(4 * chi) +
      ((7 * e6) / 120 + (81 * e8) / 1120) * Math.sin(6 * chi) +
      ((4279 * e8) / 161280) * Math.sin(8 * chi);
    return [((-45 + Math.atan2(x, -y) / rad + 540) % 360) - 180, lat / rad];
  },
};

// Register the projection before the first map that names it. The map draws
// tiles of this tile grid and does not project them again: the origin is the
// top-left corner of tile 0/0/0, and the width is its width in meters.
addProjection({
  name: 'EPSG:3413',
  projection: epsg3413,
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});

// NASA GIBS answers a WMS request for each tile. The token {bbox} becomes the
// edges of the tile in meters of EPSG:3413.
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

// The center is lng/lat, as on any other map.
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
// The module script runs once for the page, and the registry of projections is
// the same for every map.
import {addProjection} from '@map-jr/map-jr-gl';

// The converter between lng/lat and EPSG:3413 (NSIDC Sea Ice Polar
// Stereographic North, in meters): polar stereographic on the WGS 84 ellipsoid.
// With the library proj4, `proj4('EPSG:4326', definition)` has the same
// `forward` and `inverse`.
const A = 6378137,
  E = Math.sqrt(0.00669437999014),
  rad = Math.PI / 180;
const t = lat => {
  const s = E * Math.sin(lat);
  return Math.tan(Math.PI / 4 - lat / 2) / ((1 - s) / (1 + s)) ** (E / 2);
};
// ρ = K * t(lat), with the true scale at latitude 70 (lat_ts) and the central
// meridian at -45.
const K =
  (A * Math.cos(70 * rad)) /
  Math.sqrt(1 - (E * Math.sin(70 * rad)) ** 2) /
  t(70 * rad);
const e2 = E * E,
  e4 = e2 * e2,
  e6 = e4 * e2,
  e8 = e4 * e4;
const epsg3413 = {
  forward: ([lng, lat]) => {
    const r = K * t(lat * rad),
      d = (lng + 45) * rad;
    return [r * Math.sin(d), -r * Math.cos(d)];
  },
  inverse: ([x, y]) => {
    const chi = Math.PI / 2 - 2 * Math.atan(Math.hypot(x, y) / K);
    const lat =
      chi +
      (e2 / 2 + (5 * e4) / 24 + e6 / 12 + (13 * e8) / 360) * Math.sin(2 * chi) +
      ((7 * e4) / 48 + (29 * e6) / 240 + (811 * e8) / 11520) *
        Math.sin(4 * chi) +
      ((7 * e6) / 120 + (81 * e8) / 1120) * Math.sin(6 * chi) +
      ((4279 * e8) / 161280) * Math.sin(8 * chi);
    return [((-45 + Math.atan2(x, -y) / rad + 540) % 360) - 180, lat / rad];
  },
};

// Register the projection before the first map that names it. The map draws
// tiles of this tile grid and does not project them again: the origin is the
// top-left corner of tile 0/0/0, and the width is its width in meters.
addProjection({
  name: 'EPSG:3413',
  projection: epsg3413,
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});
</script>

<script setup>
// The map fills its parent element, so give the parent a height.
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

// NASA GIBS answers a WMS request for each tile. The token {bbox} becomes the
// edges of the tile in meters of EPSG:3413.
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
  <!-- The center is lng/lat, as on any other map. -->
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
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The module script runs once for the page, and the
// registry of projections is the same for every map.
import {addProjection} from '@map-jr/map-jr-gl';

// The converter between lng/lat and EPSG:3413 (NSIDC Sea Ice Polar
// Stereographic North, in meters): polar stereographic on the WGS 84 ellipsoid.
// With the library proj4, `proj4('EPSG:4326', definition)` has the same
// `forward` and `inverse`.
const A = 6378137,
  E = Math.sqrt(0.00669437999014),
  rad = Math.PI / 180;
const t = lat => {
  const s = E * Math.sin(lat);
  return Math.tan(Math.PI / 4 - lat / 2) / ((1 - s) / (1 + s)) ** (E / 2);
};
// ρ = K * t(lat), with the true scale at latitude 70 (lat_ts) and the central
// meridian at -45.
const K =
  (A * Math.cos(70 * rad)) /
  Math.sqrt(1 - (E * Math.sin(70 * rad)) ** 2) /
  t(70 * rad);
const e2 = E * E,
  e4 = e2 * e2,
  e6 = e4 * e2,
  e8 = e4 * e4;
const epsg3413 = {
  forward: ([lng, lat]) => {
    const r = K * t(lat * rad),
      d = (lng + 45) * rad;
    return [r * Math.sin(d), -r * Math.cos(d)];
  },
  inverse: ([x, y]) => {
    const chi = Math.PI / 2 - 2 * Math.atan(Math.hypot(x, y) / K);
    const lat =
      chi +
      (e2 / 2 + (5 * e4) / 24 + e6 / 12 + (13 * e8) / 360) * Math.sin(2 * chi) +
      ((7 * e4) / 48 + (29 * e6) / 240 + (811 * e8) / 11520) *
        Math.sin(4 * chi) +
      ((7 * e6) / 120 + (81 * e8) / 1120) * Math.sin(6 * chi) +
      ((4279 * e8) / 161280) * Math.sin(8 * chi);
    return [((-45 + Math.atan2(x, -y) / rad + 540) % 360) - 180, lat / rad];
  },
};

// Register the projection before the first map that names it. The map draws
// tiles of this tile grid and does not project them again: the origin is the
// top-left corner of tile 0/0/0, and the width is its width in meters.
addProjection({
  name: 'EPSG:3413',
  projection: epsg3413,
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});
</script>

<script setup>
// The map fills its parent element, so give the parent a height.

// NASA GIBS answers a WMS request for each tile. The token {bbox} becomes the
// edges of the tile in meters of EPSG:3413.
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
  <!-- The center is lng/lat, as on any other map. -->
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
import {addProjection} from '@map-jr/map-jr-gl';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

// The converter between lng/lat and EPSG:3413 (NSIDC Sea Ice Polar
// Stereographic North, in meters): polar stereographic on the WGS 84 ellipsoid.
// With the library proj4, `proj4('EPSG:4326', definition)` has the same
// `forward` and `inverse`.
const A = 6378137,
  E = Math.sqrt(0.00669437999014),
  rad = Math.PI / 180;
const t = lat => {
  const s = E * Math.sin(lat);
  return Math.tan(Math.PI / 4 - lat / 2) / ((1 - s) / (1 + s)) ** (E / 2);
};
// ρ = K * t(lat), with the true scale at latitude 70 (lat_ts) and the central
// meridian at -45.
const K =
  (A * Math.cos(70 * rad)) /
  Math.sqrt(1 - (E * Math.sin(70 * rad)) ** 2) /
  t(70 * rad);
const e2 = E * E,
  e4 = e2 * e2,
  e6 = e4 * e2,
  e8 = e4 * e4;
const epsg3413 = {
  forward: ([lng, lat]) => {
    const r = K * t(lat * rad),
      d = (lng + 45) * rad;
    return [r * Math.sin(d), -r * Math.cos(d)];
  },
  inverse: ([x, y]) => {
    const chi = Math.PI / 2 - 2 * Math.atan(Math.hypot(x, y) / K);
    const lat =
      chi +
      (e2 / 2 + (5 * e4) / 24 + e6 / 12 + (13 * e8) / 360) * Math.sin(2 * chi) +
      ((7 * e4) / 48 + (29 * e6) / 240 + (811 * e8) / 11520) *
        Math.sin(4 * chi) +
      ((7 * e6) / 120 + (81 * e8) / 1120) * Math.sin(6 * chi) +
      ((4279 * e8) / 161280) * Math.sin(8 * chi);
    return [((-45 + Math.atan2(x, -y) / rad + 540) % 360) - 180, lat / rad];
  },
};

// The module runs once for the page, and the registry of projections is the
// same for every map. Register the projection before the first map that names
// it. The map draws tiles of this tile grid and does not project them again:
// the origin is the top-left corner of tile 0/0/0, and the width is its width
// in meters.
addProjection({
  name: 'EPSG:3413',
  projection: epsg3413,
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});

// NASA GIBS answers a WMS request for each tile. The token {bbox} becomes the
// edges of the tile in meters of EPSG:3413.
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
  // The center is lng/lat, as on any other map.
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
  // The module script runs once for the page, and the registry of projections
  // is the same for every map.
  import {addProjection} from '@map-jr/map-jr-gl';

  // The converter between lng/lat and EPSG:3413 (NSIDC Sea Ice Polar
  // Stereographic North, in meters): polar stereographic on the WGS 84
  // ellipsoid. With the library proj4, `proj4('EPSG:4326', definition)` has the
  // same `forward` and `inverse`.
  const A = 6378137,
    E = Math.sqrt(0.00669437999014),
    rad = Math.PI / 180;
  const t = lat => {
    const s = E * Math.sin(lat);
    return Math.tan(Math.PI / 4 - lat / 2) / ((1 - s) / (1 + s)) ** (E / 2);
  };
  // ρ = K * t(lat), with the true scale at latitude 70 (lat_ts) and the central
  // meridian at -45.
  const K =
    (A * Math.cos(70 * rad)) /
    Math.sqrt(1 - (E * Math.sin(70 * rad)) ** 2) /
    t(70 * rad);
  const e2 = E * E,
    e4 = e2 * e2,
    e6 = e4 * e2,
    e8 = e4 * e4;
  const epsg3413 = {
    forward: ([lng, lat]) => {
      const r = K * t(lat * rad),
        d = (lng + 45) * rad;
      return [r * Math.sin(d), -r * Math.cos(d)];
    },
    inverse: ([x, y]) => {
      const chi = Math.PI / 2 - 2 * Math.atan(Math.hypot(x, y) / K);
      const lat =
        chi +
        (e2 / 2 + (5 * e4) / 24 + e6 / 12 + (13 * e8) / 360) *
          Math.sin(2 * chi) +
        ((7 * e4) / 48 + (29 * e6) / 240 + (811 * e8) / 11520) *
          Math.sin(4 * chi) +
        ((7 * e6) / 120 + (81 * e8) / 1120) * Math.sin(6 * chi) +
        ((4279 * e8) / 161280) * Math.sin(8 * chi);
      return [((-45 + Math.atan2(x, -y) / rad + 540) % 360) - 180, lat / rad];
    },
  };

  // Register the projection before the first map that names it. The map draws
  // tiles of this tile grid and does not project them again: the origin is the
  // top-left corner of tile 0/0/0, and the width is its width in meters.
  addProjection({
    name: 'EPSG:3413',
    projection: epsg3413,
    tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
  });
</script>

<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  // NASA GIBS answers a WMS request for each tile. The token {bbox} becomes the
  // edges of the tile in meters of EPSG:3413.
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

  // The center is lng/lat, as on any other map.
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
<title>The Arctic in EPSG:3413</title>
<!--
  The map shows the Arctic in
  EPSG:3413 with a raster layer of
  NASA GIBS.
-->
<map-jr id="map" center="-40,78" zoom="1.2" style="height: 500px"></map-jr>
<script type="module">
  import {addProjection} from '@map-jr/map-jr-gl';
  import '@map-jr/map-jr-gl/element';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  // The converter between lng/lat
  // and EPSG:3413 (NSIDC Sea Ice
  // Polar Stereographic North, in
  // meters): polar stereographic
  // on the WGS 84 ellipsoid. With
  // the library proj4,
  // `proj4('EPSG:4326',
  // definition)` has the same
  // `forward` and `inverse`.
  const A = 6378137,
    E = Math.sqrt(0.00669437999014),
    rad = Math.PI / 180;
  const t = lat => {
    const s = E * Math.sin(lat);
    return Math.tan(Math.PI / 4 - lat / 2) / ((1 - s) / (1 + s)) ** (E / 2);
  };
  // ρ = K * t(lat), with the true
  // scale at latitude 70 (lat_ts)
  // and the central meridian at
  // -45.
  const K =
    (A * Math.cos(70 * rad)) /
    Math.sqrt(1 - (E * Math.sin(70 * rad)) ** 2) /
    t(70 * rad);
  const e2 = E * E,
    e4 = e2 * e2,
    e6 = e4 * e2,
    e8 = e4 * e4;
  const epsg3413 = {
    forward: ([lng, lat]) => {
      const r = K * t(lat * rad),
        d = (lng + 45) * rad;
      return [r * Math.sin(d), -r * Math.cos(d)];
    },
    inverse: ([x, y]) => {
      const chi = Math.PI / 2 - 2 * Math.atan(Math.hypot(x, y) / K);
      const lat =
        chi +
        (e2 / 2 + (5 * e4) / 24 + e6 / 12 + (13 * e8) / 360) *
          Math.sin(2 * chi) +
        ((7 * e4) / 48 + (29 * e6) / 240 + (811 * e8) / 11520) *
          Math.sin(4 * chi) +
        ((7 * e6) / 120 + (81 * e8) / 1120) * Math.sin(6 * chi) +
        ((4279 * e8) / 161280) * Math.sin(8 * chi);
      return [((-45 + Math.atan2(x, -y) / rad + 540) % 360) - 180, lat / rad];
    },
  };

  // Register the projection
  // before the first map that
  // names it. The map draws tiles
  // of this tile grid and does
  // not project them again: the
  // origin is the top-left corner
  // of tile 0/0/0, and the width
  // is its width in meters.
  addProjection({
    name: 'EPSG:3413',
    projection: epsg3413,
    tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
  });

  const map = document.getElementById('map');

  // NASA GIBS answers a WMS
  // request for each tile. The
  // token {bbox} becomes the
  // edges of the tile in meters
  // of EPSG:3413. The style is an
  // object, so it goes into the
  // property mapStyle, and not
  // into the attribute map-style,
  // which takes a URL.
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

## How it works

- [`addProjection`](../reference/exports.md#addprojection) registers a coordinate reference system (CRS) under a name
  with a colon. The name is the `type` of the root property `projection` of the style. Call it before the first map
  that uses the name. The registry is the same for every map of the page.
- `projection` is an object with `forward` and `inverse` between `[lng, lat]` and `[x, y]` in the units of the CRS.
  The example writes the formulas of EPSG:3413. The result of `proj4('EPSG:4326', definition)` of the library
  [proj4](https://github.com/proj4js/proj4js) has the same two functions, and the definition of EPSG:3413 is
  `+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`.
- [`tileMatrixSet`](../reference/exports.md#tilematrixset) says where the tile grid is: `origin` is the top-left
  corner of tile 0/0/0 and `extentAtZoom0` is its width, both in meters of the CRS. The map does not project the
  content of a tile, so the tiles must come in this grid. NASA GIBS serves EPSG:3413 in this grid with 512-pixel tiles.
- NASA GIBS has no tile URLs, only a WMS service. The token `{bbox}` in the URL of a tile is the edges of the tile in
  meters of the CRS, which is what a WMS request needs.
- The center, markers, popups, `project`, `unproject` and the positions of events stay lng/lat. The camera stays inside
  the square of tile 0/0/0.

## The source and its terms

The tiles come from [NASA Global Imagery Browse Services (GIBS)](https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-information-guidance),
the layer `BlueMarble_ShadedRelief_Bathymetry` of `https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi`. NASA
states that it promotes the full and open sharing of all its data, and the capabilities document of the service says
`AccessConstraints: none` and `Fees: none`. The service allows requests from any origin. Credit NASA GIBS (the source in
the example has `attribution: 'Imagery: NASA GIBS'`). The service has no guaranteed availability, so use your own
tile server or cache for a production site.

## Limits

- A map in such a projection draws on the main thread, because the converter is a function of the page.
- The tile workers can cut a GeoJSON source in the projection only when the CRS has a `definition` and a script of
  [`importScriptInWorkers`](../reference/exports.md#importscriptinworkers) sets a projection handler. This recipe
  has no GeoJSON.
- 3D terrain, the expression `within` and custom layers are not adapted to such a projection. See
  [Differences from MapLibre GL JS](../reference/maplibre-differences.md).

## See also

- [`addProjection`](../reference/exports.md#addprojection), `removeProjection` and
  [`importScriptInWorkers`](../reference/exports.md#importscriptinworkers).
- [Show the world in Equal Earth](equal-earth.md) for the projections that are built in.
