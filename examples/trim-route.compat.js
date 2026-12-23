// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const route = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-74.0134, 40.7033], [-74.0105, 40.7048], [-74.0079, 40.7061], [-74.0062, 40.7092], [-74.0041, 40.7119], [-74.0012, 40.7131], [-73.9985, 40.7108], [-73.9969, 40.7061]]}};

// `line-progress` is 0 at the start of the line and 1 at its end. The line is transparent after `progress`.
const gradient = progress => ['step', ['line-progress'], '#3887be', progress, 'rgba(0, 0, 0, 0)'];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0052, 40.7082],
  zoom: 13.6,
  attributionControl: {compact: true},
});
const slider = Object.assign(document.createElement('input'), {type: 'range', min: 0, max: 1, step: 0.01, value: 1, ariaLabel: 'Progress'});
map.getContainer().after(slider);

map.on('load', () => {
  map.addSource('route', {type: 'geojson', lineMetrics: true, data: route});
  map.addLayer({
    id: 'route',
    type: 'line',
    source: 'route',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-width': 6, 'line-gradient': gradient(1)},
  });
});

slider.addEventListener('input', () => map.setPaintProperty('route', 'line-gradient', gradient(Number(slider.value))));
