// The module script of a page that has <div id="map" style="height: 500px"></div>. A dropdown below the map switches
// the projection.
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

// Equal Earth and equirectangular turn into Mercator between zoom 4 and 8, and the globe between zoom 11 and 12. A
// style moves the range of the flat projections with an interpolate expression of the zoom between the two names.
const describe = type => ({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  projection: {type},
  initialView: {center: [10, 30], zoom: 1},
  controls: [navigation()],
  attribution: {compact: true},
});

const map = createMap(container, describe(select.value));

// update() takes the complete description and applies what is different. initialView only sets the first view.
select.addEventListener('change', () => map.update(describe(select.value)));
