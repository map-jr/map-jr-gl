import {useState} from 'react';
import proj4 from 'proj4';
import {addProjection} from '@map-jr/map-jr-gl';
import {MapJr} from '@map-jr/map-jr-gl/react';

// The Dutch national grid, RD New. `toGrid.forward` turns a longitude and a latitude into meters of the grid.
const toGrid = proj4('EPSG:4326', '+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m');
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
      tiles: ['https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/standaard/EPSG:28992/{z}/{x}/{y}.png'],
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
  const [readout, setReadout] = useState('Click the map to read the coordinates of the grid.');
  return (
    <>
      <div style={{height: 500}}>
        <MapJr mapStyle={style} initialView={{center: [4.8835, 52.3745], zoom: 9}} attribution={{compact: true}}
          onClick={event => setReadout(gridText(event.lngLat))} />
      </div>
      <p>{readout}</p>
    </>
  );
}
