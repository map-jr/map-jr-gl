// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-98, 39],
  zoom: 3.2,
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
readout.textContent = 'Click the map to see the country and the state.';
map.getContainer().after(readout);

map.on('load', () => {
  // The compat entry reads the file without `addProtocol`.
  map.addSource('admin', {type: 'vector', url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles'});
  map.addLayer({id: 'states', type: 'line', source: 'admin', 'source-layer': 'states', minzoom: 3,
    paint: {'line-color': '#7c66dc', 'line-width': 0.6}});
  map.addLayer({id: 'countries', type: 'line', source: 'admin', 'source-layer': 'countries',
    paint: {'line-color': '#5746af', 'line-width': 2}});
});

map.on('click', async event => {
  const features = await map.querySource('admin', event.lngLat);
  readout.textContent = features.map(f => f.properties.name).join(', ') || 'Click the map to see the country and the state.';
});
