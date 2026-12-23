// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, custom} from '@map-jr/map-jr-gl/controls';

const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
const styleUrl = name => `https://styles.map-jr.org/1/${name}.json`;
let current = 0;

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
readout.textContent = `Style: ${styles[current]}`;

const button = document.createElement('button');
button.textContent = 'Next style';
button.style.cssText = 'padding:6px 12px;border:0;border-radius:16px;background:#fff;color:#222;font:13px system-ui,sans-serif;box-shadow:0 1px 4px #0004;cursor:pointer';
button.addEventListener('click', () => {
  current = (current + 1) % styles.length;
  map.patch({style: styleUrl(styles[current])});
  readout.textContent = `Style: ${styles[current]}`;
});

const map = createMap(container, {
  style: styleUrl(styles[current]),
  initialView: {center: [-74.0065, 40.7085], zoom: 13},
  attribution: {compact: true},
  controls: [navigation(), custom({key: 'next-style', position: 'top-left', element: button})],
});
