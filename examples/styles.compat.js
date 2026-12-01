// The module script of a page that has <div id="map" style="height: 500px"></div>. The compat entry has no control for
// styles, so a control of your own in the top left corner has a list of four choices: the style Elevation with and
// without 3D terrain, each in a light and a dark form. Below the map, a line of text names the choice.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const choices = [
  {label: 'Elevation, light', terrain: true, scheme: 'light'},
  {label: 'Elevation, dark', terrain: true, scheme: 'dark'},
  {label: 'Elevation flat, light', terrain: false, scheme: 'light'},
  {label: 'Elevation flat, dark', terrain: false, scheme: 'dark'},
];
// The terrain of the style Elevation, which setTerrain sets again after a flat choice.
const terrain = {source: 'terrarium', exaggeration: 0.5};

// A control of MapLibre GL JS: an object with onAdd, which returns the element of the control, and onRemove.
class StylesControl {
  onAdd(map) {
    this.container = document.createElement('div');
    // The class maplibregl-ctrl lets the element take clicks. Its look is yours.
    this.container.className = 'maplibregl-ctrl';
    const select = this.container.appendChild(document.createElement('select'));
    select.setAttribute('aria-label', 'Style');
    for (const [index, choice] of choices.entries()) select.append(new Option(choice.label, index));
    select.addEventListener('change', () => {
      const choice = choices[select.value];
      // The compat entry does not set `color-scheme`, which the style reads as global state.
      map.setGlobalStateProperty('color-scheme', choice.scheme);
      map.setTerrain(choice.terrain ? terrain : null);
      // `relief: false` also turns off the hillshade and the labels of peaks, so that the map loads no elevation tiles.
      map.setGlobalStateProperty('relief', choice.terrain);
      readout.textContent = choice.label;
    });
    return this.container;
  }
  onRemove() {
    this.container.remove();
  }
}

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation.json',
  center: [7.6586, 45.9763],
  zoom: 11.8,
  pitch: 72,
  bearing: 30,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new StylesControl(), 'top-left');

const readout = document.createElement('p');
map.getContainer().after(readout);
readout.textContent = choices[0].label;
