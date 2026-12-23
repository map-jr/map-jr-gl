// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const route = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-74.0134, 40.7033], [-74.0105, 40.7048], [-74.0079, 40.7061], [-74.0062, 40.7092], [-74.0041, 40.7119], [-74.0012, 40.7131], [-73.9985, 40.7108], [-73.9969, 40.7061]]}};

// `line-progress` is 0 at the start of the line and 1 at its end. The line is transparent after `progress`.
const routeLayer = progress => ({
  id: 'route',
  type: 'line',
  source: 'route',
  layout: {'line-cap': 'round', 'line-join': 'round'},
  paint: {'line-width': 6, 'line-gradient': ['step', ['line-progress'], '#3887be', progress, 'rgba(0, 0, 0, 0)']},
});

const container = document.getElementById('map');
const slider = Object.assign(document.createElement('input'), {type: 'range', min: 0, max: 1, step: 0.01, value: 1, ariaLabel: 'Progress'});
container.after(slider);

const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0052, 40.7082], zoom: 13.6},
  data: {route},
  layers: [routeLayer(1)],
  attribution: {compact: true},
});

slider.addEventListener('input', () => map.patch({layers: [routeLayer(Number(slider.value))]}));
