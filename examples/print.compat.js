// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [7.45, 46.948],
  zoom: 13,
});

async function save() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await map.toBlob());
  link.download = 'map.png';
  link.click();
}

const buttons = [
  ['Print', () => window.print()],
  ['Save as an image', save],
].map(([text, onClick]) => {
  const button = document.createElement('button');
  button.textContent = text;
  button.addEventListener('click', onClick);
  return button;
});
map.getContainer().after(...buttons);

// Hides the buttons on the printed page.
const sheet = document.createElement('style');
sheet.textContent = '@media print { button { display: none; } }';
document.head.append(sheet);
