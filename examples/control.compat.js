// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
const styleUrl = name => `https://styles.map-jr.org/1/${name}.json`;
let current = 0;

// Your own control is an object with the methods onAdd and onRemove.
class NextStyleControl {
  onAdd(map) {
    this.container = document.createElement('div');
    this.container.className = 'maplibregl-ctrl';
    const button = this.container.appendChild(document.createElement('button'));
    button.textContent = 'Next style';
    button.style.cssText = 'padding:6px 12px;border:0;border-radius:16px;background:#fff;color:#222;font:13px system-ui,sans-serif;box-shadow:0 1px 4px #0004;cursor:pointer';
    button.addEventListener('click', () => {
      current = (current + 1) % styles.length;
      map.setStyle(styleUrl(styles[current]));
      readout.textContent = `Style: ${styles[current]}`;
    });
    return this.container;
  }
  onRemove() {
    this.container.remove();
  }
}

const map = new Map({container: 'map', style: styleUrl(styles[current]), center: [-74.0065, 40.7085], zoom: 13, attributionControl: {compact: true}});
map.addControl(new NavigationControl());
map.addControl(new NextStyleControl(), 'top-left');
const readout = document.createElement('p');
map.getContainer().after(readout);
readout.textContent = `Style: ${styles[current]}`;
