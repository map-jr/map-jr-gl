// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const style = {
  version: 8,
  sources: {openmaptiles: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'}},
  layers: [
    {id: 'land', type: 'background', paint: {'background-color': '#f2efe9'}},
    {id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: {'fill-color': '#aad3df'}},
    {id: 'roads', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false],
      paint: {'line-color': '#e3a04f', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 4]}},
    {id: 'shields', type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation_name', filter: ['has', 'route_1_ref'],
      layout: {
        'icon-image': ['concat', 'shield|', ['coalesce', ['get', 'route_1_network'], ''], '|', ['get', 'route_1_ref']],
        'symbol-placement': 'line', 'symbol-spacing': 300, 'icon-rotation-alignment': 'viewport',
      }},
  ],
};

function shield(name) {
  const [, network, ref] = name.split('|');
  // The number comes from the tiles, so escape the characters that XML reserves.
  const text = ref.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
  const width = 10 + 7 * ref.length;
  const [fill, color] = network === 'US:I' ? ['#2a57a5', '#fff'] : network === 'US:US' ? ['#fff', '#222'] : ['#fdf6d8', '#5b4f1f'];
  return `<svg viewBox="0 0 ${width} 20"><rect x="1" y="1" width="${width - 2}" height="18" rx="4" fill="${fill}" stroke="#222" stroke-width="1.2"/>` +
    `<text x="${width / 2}" y="14.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="${color}">${text}</text></svg>`;
}

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

const map = createMap(container, {style, initialView: {center: [-74.0, 40.75], zoom: 10.5}, attribution: {compact: true}});

map.listen('styleimagemissing', e => {
  if (!e.id.startsWith('shield|')) return;
  map.patch({images: {[e.id]: shield(e.id)}});
  const made = Object.keys(map.description.images).length;
  readout.textContent = `${made} shields made so far`;
});
