// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {label: 'Elevation flat', style: elevation, terrain: null, globalState: {relief: false}, colorSchemes: true},
];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);

let label = entries[0].label, scheme = 'auto';
const show = () => { readout.textContent = `${label}, ${scheme}`; };

const map = createMap(container, {
  style: elevation,
  colorScheme: 'auto',
  onColorSchemeChange: value => { scheme = value; show(); },
  initialView: {center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, bearing: 30},
  controls: [
    styles({entries, onStyleChange: chosen => { label = chosen.label; show(); }}),
    navigation(),
  ],
  attribution: {compact: true},
});
show();
