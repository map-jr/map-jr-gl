// Needs <div id="map" style="height: 500px"></div> on the page.
import {GlobeControl, Map, Marker, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const cities = [
  {name: 'New York', center: [-74.0, 40.7]},
  {name: 'Nairobi', center: [36.8, -1.3]},
  {name: 'Tokyo', center: [139.7, 35.7]},
];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [10, 30],
  zoom: 1.5,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new GlobeControl());
map.on('style.load', () => {
  map.setProjection({type: 'globe'});
  map.setSky({...map.getSky(), 'space-color': '#010b19', 'star-intensity': 0.6});
});

const buttons = cities.map(city => {
  new Marker().setLngLat(city.center).addTo(map);
  const button = document.createElement('button');
  button.textContent = city.name;
  button.addEventListener('click', () => map.easeTo({center: city.center, duration: 2000}));
  return button;
});
map.getContainer().after(...buttons);
