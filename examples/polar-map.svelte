<script module>
  // The module script runs once for the page, and the registry of projections is the same for every map.
  import {addProjection} from '@map-jr/map-jr-gl';

  // The converter between lng/lat and EPSG:3413 (NSIDC Sea Ice Polar Stereographic North, in meters): polar
  // stereographic on the WGS 84 ellipsoid. With the library proj4, `proj4('EPSG:4326', definition)` has the same
  // `forward` and `inverse`.
  const A = 6378137, E = Math.sqrt(0.00669437999014), rad = Math.PI / 180;
  const t = lat => {
    const s = E * Math.sin(lat);
    return Math.tan(Math.PI / 4 - lat / 2) / ((1 - s) / (1 + s)) ** (E / 2);
  };
  // ρ = K * t(lat), with the true scale at latitude 70 (lat_ts) and the central meridian at -45.
  const K = (A * Math.cos(70 * rad)) / Math.sqrt(1 - (E * Math.sin(70 * rad)) ** 2) / t(70 * rad);
  const e2 = E * E, e4 = e2 * e2, e6 = e4 * e2, e8 = e4 * e4;
  const epsg3413 = {
    forward: ([lng, lat]) => {
      const r = K * t(lat * rad), d = (lng + 45) * rad;
      return [r * Math.sin(d), -r * Math.cos(d)];
    },
    inverse: ([x, y]) => {
      const chi = Math.PI / 2 - 2 * Math.atan(Math.hypot(x, y) / K);
      const lat = chi + (e2 / 2 + (5 * e4) / 24 + e6 / 12 + (13 * e8) / 360) * Math.sin(2 * chi)
        + ((7 * e4) / 48 + (29 * e6) / 240 + (811 * e8) / 11520) * Math.sin(4 * chi)
        + ((7 * e6) / 120 + (81 * e8) / 1120) * Math.sin(6 * chi) + ((4279 * e8) / 161280) * Math.sin(8 * chi);
      return [((((-45 + Math.atan2(x, -y) / rad) + 540) % 360) - 180), lat / rad];
    },
  };

  // Register the projection before the first map that names it. The map draws tiles of this tile grid and does not
  // project them again: the origin is the top-left corner of tile 0/0/0, and the width is its width in meters.
  addProjection({name: 'EPSG:3413', projection: epsg3413, tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608}});
</script>

<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  // NASA GIBS answers a WMS request for each tile. The token {bbox} becomes the edges of the tile in meters of EPSG:3413.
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
