// The module script of a page that has <div id="map" style="height: 500px"></div>. A dropdown below the map switches
// between a sky and a light of the day, of the dusk and of the night.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

// The light shades the sides of the 3D buildings. Its position is [distance, azimuth, polar angle], and a polar angle
// near 90 puts the sun near the horizon.
const times = {
  day: {
    sky: {'sky-color': '#5ea4f0', 'horizon-color': '#d8ecff', 'sky-horizon-blend': 0.6},
    light: {anchor: 'map', position: [1.15, 210, 30], color: '#ffffff', intensity: 0.5},
  },
  dusk: {
    sky: {'sky-color': '#2b2d5c', 'horizon-color': '#f59a5b', 'sky-horizon-blend': 0.8},
    light: {anchor: 'map', position: [1.15, 270, 80], color: '#ffb47a', intensity: 0.35},
  },
  // At night the sky-color is transparent, so the space-color and the stars of star-intensity show through the sky
  // above the horizon.
  night: {
    sky: {'sky-color': 'rgba(0, 0, 0, 0)', 'horizon-color': '#26335c', 'sky-horizon-blend': 0.5, 'space-color': '#070b1c', 'star-intensity': 0.8},
    light: {anchor: 'map', position: [1.15, 30, 50], color: '#9fb2e6', intensity: 0.15},
  },
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/openfreemap-liberty.json',
  center: [-74.013, 40.706],
  zoom: 15.5,
  pitch: 75,
  bearing: 30,
  maxPitch: 85,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());

const select = document.createElement('select');
select.ariaLabel = 'Time of day';
for (const name of Object.keys(times)) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  select.append(option);
}
map.getContainer().after(select);

// As in MapLibre GL JS, setSky replaces the sky, and setLight changes the keys of the light that it names.
const show = ({sky, light}) => { map.setSky(sky); map.setLight(light); };
map.on('style.load', () => show(times[select.value]));
select.addEventListener('change', () => show(times[select.value]));
