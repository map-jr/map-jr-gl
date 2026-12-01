// The module script of a page that has <div id="map" style="height: 500px"></div>. A dropdown below the map switches
// the projection.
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

// As in MapLibre GL JS, the projection is set when the style has loaded.
// MapLibre GL JS does not know the names 'equal-earth' and 'equirectangular'.
// Equal Earth and equirectangular turn into Mercator between zoom 4 and 8, and
// the globe between zoom 11 and 12.
map.on('style.load', () => map.setProjection({type: select.value}));
select.addEventListener('change', () => map.setProjection({type: select.value}));
