// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const earthquakes = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

// The layer and the legend read the same list: each color starts at a magnitude.
const steps = [
  {from: 0, color: '#f6c85f'},
  {from: 2, color: '#ee8a3c'},
  {from: 4, color: '#d6453d'},
  {from: 6, color: '#7a1733'},
];
const layer = {
  id: 'earthquakes',
  type: 'circle',
  source: 'earthquakes',
  filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
  paint: {
    'circle-color': ['step', ['get', 'mag'], steps[0].color, ...steps.slice(1).flatMap(step => [step.from, step.color])],
    'circle-radius': 5,
    'circle-stroke-color': '#fff',
    'circle-stroke-width': 1,
  },
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-103.6, 40.7],
  zoom: 3,
  attributionControl: {compact: true},
});

const label = document.createElement('label');
const slider = Object.assign(document.createElement('input'), {type: 'range', min: 0, max: 7, step: 0.5, value: 0});
label.append('Smallest magnitude', slider);
const legend = document.createElement('p');
for (const {from, color} of steps) {
  const dot = document.createElement('span');
  dot.style.color = color;
  dot.textContent = ' ● ';
  legend.append(dot, `from ${from}`);
}
map.getContainer().after(label, legend);

map.on('load', () => {
  map.setGlobalStateProperty('minimum', Number(slider.value));
  map.addSource('earthquakes', {type: 'geojson', data: earthquakes});
  map.addLayer(layer);
  slider.addEventListener('input', () => map.setGlobalStateProperty('minimum', Number(slider.value)));
});
