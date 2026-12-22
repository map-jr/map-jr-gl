// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 16.2,
});
map.setCursor('crosshair');

const output = document.createElement('p');
output.textContent = 'Click the map to list what is there.';
map.getContainer().after(output);

let clicks = 0;
map.on('click', async event => {
  const click = ++clicks;
  const {x, y} = event.point;
  // A box of 8 pixels around the click.
  const features = await map.queryRenderedFeatures([[x - 8, y - 8], [x + 8, y + 8]]);
  if (click !== clicks) return; // a newer click is waiting for its answer
  const list = features.map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim()).join(', ');
  output.textContent = `${features.length} features within 8 pixels: ${list}`;
});
