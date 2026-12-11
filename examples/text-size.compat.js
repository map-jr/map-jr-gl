// The module script of a page that has <div id="map" style="height: 500px"></div>. The labels follow the root font size
// of the page: 20 pixels draw them 1.25 times as large as the style's 16. A line of text below the map has that font
// size and names the factor.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const container = document.getElementById('map');
// `1rem` is the root font size, which follows the browser's default font size unless the page's CSS sets it.
const readout = document.createElement('p');
readout.style.fontSize = '1rem';
container.after(readout);
const textScale = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;

// The option `scaleFactor` and `setScaleFactor` exist in this library and in Mapbox GL JS, not in MapLibre GL JS.
const map = new Map({
  container,
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.9855, 40.758],
  zoom: 15,
  scaleFactor: textScale(),
});

// The line changes its size when the root font size changes. The observer also runs once at the start.
new ResizeObserver(() => {
  const scaleFactor = textScale();
  readout.textContent = `Label scale: ${scaleFactor}`;
  map.setScaleFactor(scaleFactor);
}).observe(readout);
