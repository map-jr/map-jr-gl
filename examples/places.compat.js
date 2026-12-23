// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, Popup} from '@map-jr/map-jr-gl/maplibre-compat';

const colors = {museum: '#8a4fd3', park: '#2e9d5b'};
const places = [
  {name: 'The Met', kind: 'museum', lngLat: [-73.9632, 40.7794]},
  {name: 'MoMA', kind: 'museum', lngLat: [-73.9776, 40.7614]},
  {name: 'Whitney Museum', kind: 'museum', lngLat: [-74.0089, 40.7396]},
  {name: 'Central Park', kind: 'park', lngLat: [-73.9712, 40.7747]},
  {name: 'Bryant Park', kind: 'park', lngLat: [-73.9832, 40.7536]},
  {name: 'Battery Park', kind: 'park', lngLat: [-74.0165, 40.7033]},
];
const toPoints = list => ({
  type: 'FeatureCollection',
  features: list.map(({name, kind, lngLat}) => ({
    type: 'Feature',
    properties: {name, kind, color: colors[kind]},
    geometry: {type: 'Point', coordinates: lngLat},
  })),
});

const pin = '<svg viewBox="0 0 24 31"><path fill="{{color}}" stroke="#fff" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
const layers = [
  {
    id: 'pins', type: 'symbol', source: 'places',
    layout: {'icon-image': 'pin', 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true},
  },
  {
    id: 'names', type: 'symbol', source: 'places',
    layout: {'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.3]},
    paint: {'text-halo-color': '#fff', 'text-halo-width': 1.5},
  },
];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.985, 40.742],
  zoom: 11.4,
  attributionControl: {compact: true},
});
map.on('load', async () => {
  await map.addImage('pin', pin);
  map.addSource('places', {type: 'geojson', data: toPoints(places)});
  for (const layer of layers) map.addLayer(layer);
});

const popup = new Popup({anchor: 'bottom', offset: [0, -31]});
map.on('click', 'pins', event => {
  const place = event.features[0];
  popup.setLngLat(place.geometry.coordinates)
    .setText(`${place.properties.name} (${place.properties.kind})`)
    .addTo(map);
});

let museumsOnly = false;
const button = document.createElement('button');
button.textContent = 'Show only museums';
button.onclick = () => {
  museumsOnly = !museumsOnly;
  popup.remove();
  map.getSource('places')?.setData(toPoints(museumsOnly ? places.filter(place => place.kind === 'museum') : places));
  button.textContent = museumsOnly ? 'Show all places' : 'Show only museums';
};
map.getContainer().after(button);
