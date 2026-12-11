// The module script of a page that has <div id="map" style="height: 500px"></div>. The labels follow the reader's default
// font size in the browser: 20 pixels draw them 1.25 times as large as the style's 16. The page's own root font size
// does not count. A line of text below the map has the default font size and names the factor.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const container = document.getElementById('map');
// `medium` is the reader's default font size, which the page's CSS for `html` does not change. A monospace font
// would make it smaller, so the line names a family.
const readout = document.createElement('p');
readout.style.font = 'medium sans-serif';
container.after(readout);
const textScale = () => parseFloat(getComputedStyle(readout).fontSize) / 16;

// The option `scaleFactor` and `setScaleFactor` exist in this library and in Mapbox GL JS, not in MapLibre GL JS.
const map = new Map({
  container,
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.9855, 40.758],
  zoom: 15,
  scaleFactor: textScale(),
});

// The line changes its size when the reader changes the setting. The observer also runs once at the start.
new ResizeObserver(() => {
  const scaleFactor = textScale();
  readout.textContent = `Label scale: ${scaleFactor}`;
  map.setScaleFactor(scaleFactor);
}).observe(readout);
