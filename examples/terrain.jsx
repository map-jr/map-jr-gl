import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const sources = {
  // The height of the ground at each position.
  dem: {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
    attribution: '© Mapterhorn',
  },
  // A line every 100 meters, and a major line every 500 meters.
  contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
};
const layers = [
  {
    id: 'heights',
    type: 'color-relief',
    source: 'dem',
    before: 'water',
    paint: {
      'color-relief-color': [
        'interpolate', ['linear'], ['elevation'],
        1500, '#b9d3a0', 2300, '#ece3b8', 3000, '#d3bfa6', 3800, '#ffffff',
      ],
    },
  },
  {
    id: 'hills',
    type: 'hillshade',
    source: 'dem',
    before: 'water',
    paint: {'hillshade-exaggeration': 0.2},
  },
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    before: 'water',
    paint: {'line-color': '#8a6f55', 'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4]},
  },
];

export default function Terrain() {
  const map = useRef(null);
  const [relief, setRelief] = useState({source: 'dem', exaggeration: 1.5});
  const [meters, setMeters] = useState(null);

  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://tiles.openfreemap.org/styles/positron"
          initialView={{center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25}}
          sources={sources}
          terrain={relief}
          layers={layers}
          controls={[navigation(), terrain({source: 'dem', exaggeration: 1.5, onTerrainChange: setRelief})]}
          attribution={{compact: true}}
          onClick={async event => setMeters(await map.current.queryElevation(event.lngLat))}
        />
      </div>
      <p>{meters === null ? 'Click the map to read the height of the ground.' : `Height: ${Math.round(meters)} m`}</p>
    </>
  );
}
