// The module script of a page that has <div id="map" style="height: 500px"></div>. A legend is on the map, and a line
// of text below the map lists what a click finds.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const boundaryFile = 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles';

const map = new Map({container: 'map', style, center: [-98, 39], zoom: 3.2, attributionControl: {compact: true}});
const readout = document.createElement('p');
map.getContainer().after(readout);

map.on('load', () => {
  // A PMTiles file on a usual file host. You do not need the pmtiles library or `addProtocol`.
  map.addSource('admin', {type: 'vector', url: 'pmtiles://' + boundaryFile});
  map.addLayer({id: 'states', type: 'line', source: 'admin', 'source-layer': 'states', minzoom: 3,
    paint: {'line-color': '#7c66dc', 'line-width': 0.6, 'line-opacity': 0.6}});
  map.addLayer({id: 'countries', type: 'line', source: 'admin', 'source-layer': 'countries',
    paint: {'line-color': '#5746af', 'line-width': 2}});
});

map.on('click', async e => {
  const features = await map.querySource('admin', e.lngLat);
  readout.textContent = features.map(f => f.properties.name).filter(Boolean).join(' · ') || 'Nothing here';
});
readout.textContent = 'Click to list the country and the state or province';

// The legend is in a corner of the map. It takes no pointer events, so a click on it reaches the map.
const legend = document.createElement('div');
legend.style.cssText = 'position:absolute;top:8px;left:8px;z-index:1;pointer-events:none;display:flex;flex-direction:column;padding:7px 10px;border-radius:8px;background:#fffe;color:#222;font:12px/1.5 system-ui,sans-serif;box-shadow:0 1px 4px #0003';
legend.appendChild(document.createElement('b')).textContent = 'From one PMTiles file';
for (const [line, text] of [['2px solid #5746af', 'Country borders'], ['1px solid #7c66dc', 'States and provinces (from zoom 3)']]) {
  const item = legend.appendChild(document.createElement('div'));
  item.appendChild(document.createElement('span')).style.cssText = `display:inline-block;width:22px;margin-right:7px;vertical-align:middle;border-top:${line}`;
  item.append(text);
}
legend.appendChild(document.createElement('small')).textContent = 'The base map below them is a usual tile source.';
map.getContainer().append(legend);
