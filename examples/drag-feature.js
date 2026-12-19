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
const dot = lngLat => ({type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: lngLat}});

const map = createMap(container, {
  style, initialView: {center: NYC, zoom: 14}, attribution: {compact: true},
  data: {dot: dot(NYC)},
  layers: [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}],
  // The user can drag the features of this layer. A press on the dot does not pan the map.
  interactiveLayers: [{layer: 'dot', draggable: true}],
  // The map does not move the dot: the application writes the new position into `data`.
  onFeatureDrag: event => {
    map.patch({data: {dot: dot(event.lngLat)}});
    show(event.phase === 'end' ? `Dropped at ${at(event.lngLat)}` : `Moving: ${at(event.lngLat)}`);
  },
});
show(`Drag the dot. It is at ${at(NYC)}`);
