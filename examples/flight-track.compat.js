// The module script of a page that has <div id="map" style="height: 500px"></div>. A flight track climbs out of
// LaGuardia to 1600 m, and its shadow lies on the ground under it.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

// The third coordinate of each point is its height in meters.
const track = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-73.874, 40.777, 0], [-73.861, 40.785, 150], [-73.846, 40.795, 400], [-73.832, 40.81, 700], [-73.822, 40.83, 1000], [-73.821, 40.85, 1300], [-73.83, 40.87, 1600]]}};
const plane = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]}};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.85, 40.82],
  zoom: 11.5,
  pitch: 60,
  bearing: -20,
  attributionControl: {compact: true},
});

map.on('load', () => {
  // With heightMode 'absolute' (a draft of the MapLibre style specification), the line and circle layers of the source
  // draw each point at its third coordinate above sea level. MapLibre GL JS 6 does not know the option and does not add
  // this source.
  map.addSource('flight', {type: 'geojson', heightMode: 'absolute', data: {type: 'FeatureCollection', features: [track, plane]}});
  map.addSource('shadow', {type: 'geojson', data: track});
  map.addLayer({id: 'shadow', type: 'line', source: 'shadow', paint: {'line-color': '#000', 'line-opacity': 0.3, 'line-width': 3}});
  map.addLayer({id: 'track', type: 'line', source: 'flight', layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': '#e55e5e', 'line-width': 4}});
  map.addLayer({id: 'plane', type: 'circle', source: 'flight', filter: ['==', ['geometry-type'], 'Point'], paint: {'circle-radius': 7, 'circle-color': '#e55e5e', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2}});
});
