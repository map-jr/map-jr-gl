// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation} from '@map-jr/map-jr-gl/controls';

const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];

const container = document.getElementById('map');
const select = document.createElement('select');
select.ariaLabel = 'Projection';
for (const name of projections) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  select.append(option);
}
select.value = 'equal-earth';
container.after(select);

const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  projection: {type: select.value},
  initialView: {center: [10, 30], zoom: 1},
  controls: [navigation()],
  attribution: {compact: true},
});

select.addEventListener('change', () => map.patch({projection: {type: select.value}}));
