// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl, TerrainControl} from '@map-jr/map-jr-gl/maplibre-compat';

const relief = {source: 'dem', exaggeration: 1.5};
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
    paint: {'hillshade-exaggeration': 0.2},
  },
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    paint: {'line-color': '#8a6f55', 'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4]},
  },
];

const map = new Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/positron',
  center: [7.6586, 45.9763],
  zoom: 12.4,
  pitch: 60,
  bearing: 25,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new TerrainControl(relief));
map.on('style.load', () => {
  for (const [id, source] of Object.entries(sources)) map.addSource(id, source);
  map.setTerrain(relief);
  // Draw the layers below the layer water of the style.
  for (const layer of layers) map.addLayer(layer, 'water');
});

const readout = document.createElement('p');
readout.textContent = 'Click the map to read the height of the ground.';
map.getContainer().after(readout);
map.on('click', async event => {
  const meters = await map.queryElevation(event.lngLat);
  readout.textContent = `Height: ${Math.round(meters)} m`;
});
