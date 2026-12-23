// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const container = document.getElementById('map');
const output = document.createElement('p');
output.textContent = 'Click the map to list what is there.';
container.after(output);

let clicks = 0;
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 16.2},
  cursor: 'crosshair',
  onClick: async event => {
    const click = ++clicks;
    const features = await map.queryFeatures(event.point, {radius: 8});
    if (click !== clicks) return; // a newer click is waiting for its answer
    const list = features.map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim()).join(', ');
    output.textContent = `${features.length} features within 8 pixels: ${list}`;
  },
});
