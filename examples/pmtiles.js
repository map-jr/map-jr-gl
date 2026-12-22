// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const container = document.getElementById('map');
const readout = document.createElement('p');
readout.textContent = 'Click the map to see the country and the state.';
container.after(readout);

const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-98, 39], zoom: 3.2},
  attribution: {compact: true},
  sources: {admin: {type: 'vector', url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles'}},
  layers: [
    {id: 'states', type: 'line', source: 'admin', 'source-layer': 'states', minzoom: 3,
      paint: {'line-color': '#7c66dc', 'line-width': 0.6}},
    {id: 'countries', type: 'line', source: 'admin', 'source-layer': 'countries',
      paint: {'line-color': '#5746af', 'line-width': 2}},
  ],
  onClick: async event => {
    const features = await map.querySource('admin', event.lngLat);
    readout.textContent = features.map(f => f.properties.name).join(', ') || 'Click the map to see the country and the state.';
  },
});
