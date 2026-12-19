// The module script of a page that has <div id="map" style="height: 500px"></div>. A line of text below the map gives
// the position of the dot.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const map = new Map({container: 'map', style, center: NYC, zoom: 14, attributionControl: {compact: true}});
const readout = document.createElement('p');
map.getContainer().after(readout);
const show = text => { readout.textContent = text; };
const at = ({lng, lat}) => `${lng.toFixed(5)}, ${lat.toFixed(5)}`;
const dot = ({lng, lat}) => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}});

let dragging = false;
map.on('load', () => {
  map.addSource('dot', {type: 'geojson', data: dot({lng: NYC[0], lat: NYC[1]})});
  map.addLayer({id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}});

  // A press on the dot takes the gesture: with preventDefault(), the map does not pan.
  for (const type of ['mousedown', 'touchstart']) {
    map.on(type, 'dot', event => {
      event.preventDefault();
      dragging = true;
    });
  }
  for (const type of ['mousemove', 'touchmove']) {
    map.on(type, event => {
      if (!dragging) return;
      map.getSource('dot').setData(dot(event.lngLat));
      show(`Moving: ${at(event.lngLat)}`);
    });
  }
  for (const type of ['mouseup', 'touchend', 'touchcancel']) {
    map.on(type, event => {
      if (!dragging) return;
      dragging = false;
      show(`Dropped at ${at(event.lngLat ?? map.getCenter())}`);
    });
  }
});
show('Drag the dot. It is at -74.00650, 40.70850');
