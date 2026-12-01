// The module script of a page that has <div id="map" style="height: 500px"></div>. A button of the map opens a list of
// four pictures: the style Elevation with and without 3D terrain, each in a light and a dark form. Below the map, a
// line of text names the choice.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
// `colorSchemes` gives an entry a light and a dark picture. `terrain: null` and `relief: false` turn off the terrain,
// the hillshade and the labels of peaks of the style, so that the map loads no elevation tiles.
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {label: 'Elevation flat', style: elevation, terrain: null, globalState: {relief: false}, colorSchemes: true},
];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

let entry = entries[0], scheme = 'auto';
const show = () => { readout.textContent = `${entry.label}, ${scheme}`; };
// The control sets the style, the terrain, the global state and `colorScheme` of a choice on the map. `onStyleChange` and
// `onColorSchemeChange` keep the choice, so that a later `map.update(describe())` does not set the first entry again.
const controls = [
  styles({entries, onStyleChange: chosen => { entry = chosen; show(); }}),
  navigation(),
];
const describe = () => ({
  style: entry.style,
  terrain: entry.terrain,
  globalState: entry.globalState,
  colorScheme: scheme,
  onColorSchemeChange: value => { scheme = value; show(); },
  initialView: {center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, bearing: 30},
  controls,
  attribution: {compact: true},
});
const map = createMap(container, describe());
show();
