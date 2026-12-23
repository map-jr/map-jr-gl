// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const choices = [
  {label: 'Elevation, light', terrain: true, scheme: 'light'},
  {label: 'Elevation, dark', terrain: true, scheme: 'dark'},
  {label: 'Elevation flat, light', terrain: false, scheme: 'light'},
  {label: 'Elevation flat, dark', terrain: false, scheme: 'dark'},
];
const terrain = {source: 'terrarium', exaggeration: 0.5};

// styles() is a control of createMap. This <select> has the same four choices.
class StylesControl {
  onAdd(map) {
    this.container = document.createElement('div');
    this.container.className = 'maplibregl-ctrl';
    const select = this.container.appendChild(document.createElement('select'));
    select.setAttribute('aria-label', 'Style');
    for (const [index, choice] of choices.entries()) select.append(new Option(choice.label, index));
    select.addEventListener('change', () => {
      const choice = choices[select.value];
      map.setGlobalStateProperty('color-scheme', choice.scheme);
      map.setTerrain(choice.terrain ? terrain : null);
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
