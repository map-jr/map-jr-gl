// The module script of a page that has <div id="map" style="height: 500px"></div>. A line of text below the map gives
// the position of the dot.
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
const show = text => { readout.textContent = text; };
const at = ([lng, lat]) => `${lng.toFixed(5)}, ${lat.toFixed(5)}`;
const dot = lngLat => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: lngLat}});

const map = createMap(container, {
  style, initialView: {center: NYC, zoom: 14}, attribution: {compact: true},
  data: {dot: dot(NYC)},
  layers: [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}],
  // A press has the features of these layers under it.
  interactiveLayers: ['dot'],
});

let dragging = false;
// A press on the dot takes the gesture: with preventDefault(), the map does not pan. The map waits for `features` before it starts a drag.
for (const type of ['mousedown', 'touchstart']) {
  map.listen(type, event => {
    if (!event.features.length) return;
    event.preventDefault();
    dragging = true;
  });
}
for (const type of ['mousemove', 'touchmove']) {
  map.listen(type, event => {
    if (!dragging) return;
    map.patch({data: {dot: dot(event.lngLat)}});
    show(`Moving: ${at(event.lngLat)}`);
  });
}
for (const type of ['mouseup', 'touchend', 'touchcancel']) {
  map.listen(type, event => {
    if (!dragging) return;
    dragging = false;
    show(`Dropped at ${at(event.lngLat ?? NYC)}`);
  });
}
show(`Drag the dot. It is at ${at(NYC)}`);
