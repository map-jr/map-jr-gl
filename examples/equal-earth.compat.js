// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [10, 30],
  zoom: 1,
  attributionControl: {compact: true},
});

const select = document.createElement('select');
select.ariaLabel = 'Projection';
for (const name of projections) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  select.append(option);
}
select.value = 'equal-earth';
map.getContainer().after(select);

map.addControl(new NavigationControl());

map.on('style.load', () => map.setProjection({type: select.value}));
select.addEventListener('change', () => map.setProjection({type: select.value}));
