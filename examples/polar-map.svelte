<script module>
  import proj4 from 'proj4';
  import {addProjection} from '@map-jr/map-jr-gl';

  // Register the projection before the first map that uses it.
  addProjection({
    name: 'EPSG:3413',
    projection: proj4('EPSG:4326', '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +datum=WGS84 +units=m'),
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

<div {@attach mapJr({description})} style="height: 500px"></div>
