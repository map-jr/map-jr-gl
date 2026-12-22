// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const relief = {source: 'terrarium', exaggeration: 1.5};
let unit = 'm', meters = null;

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation.json',
  initialView: {center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25},
  terrain: relief,
  globalState: {'elevation-unit': unit},
  controls: [navigation(), terrain(relief)],
  attribution: {compact: true},
  onClick: async event => {
    meters = await map.queryElevation(event.lngLat);
    showHeight();
  },
});

const button = document.createElement('button');
const readout = document.createElement('p');
document.getElementById('map').after(button, readout);

function showHeight() {
  const height = unit === 'm' ? meters : meters * 3.28084;
  readout.textContent = meters === null ? 'Click the map to read a height.' : `Height: ${Math.round(height)} ${unit}`;
  button.textContent = unit === 'm' ? 'Show feet' : 'Show meters';
}
button.addEventListener('click', () => {
  unit = unit === 'm' ? 'ft' : 'm';
  map.patch({globalState: {'elevation-unit': unit}});
  showHeight();
});
showHeight();
