// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl, TerrainControl} from '@map-jr/map-jr-gl/maplibre-compat';

const relief = {source: 'terrarium', exaggeration: 1.5};
let unit = 'm', meters = null;

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation.json',
  center: [7.6586, 45.9763],
  zoom: 12.4,
  pitch: 60,
  bearing: 25,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new TerrainControl(relief));
map.on('style.load', () => {
  map.setTerrain(relief);
  map.setGlobalStateProperty('elevation-unit', unit);
});
map.on('click', async event => {
  meters = await map.queryElevation(event.lngLat);
  showHeight();
});

const button = document.createElement('button');
const readout = document.createElement('p');
map.getContainer().after(button, readout);

function showHeight() {
  const height = unit === 'm' ? meters : meters * 3.28084;
  readout.textContent = meters === null ? 'Click the map to read a height.' : `Height: ${Math.round(height)} ${unit}`;
  button.textContent = unit === 'm' ? 'Show feet' : 'Show meters';
}
button.addEventListener('click', () => {
  unit = unit === 'm' ? 'ft' : 'm';
  map.setGlobalStateProperty('elevation-unit', unit);
  showHeight();
});
showHeight();
