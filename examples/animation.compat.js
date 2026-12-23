// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';

// live, follow and animations are options of createMap. This code moves a marker
// and the map in each frame.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated car on FDR Drive, which sends its position once a second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  const t = 1 - Math.abs(step++ % (2 * STEPS) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};

const start = nextPosition();
document.head.append(Object.assign(document.createElement('style'), {textContent: `
  .me { position: relative; width: 0; height: 0; }
  .me::before, .me::after {
    content: ''; position: absolute; border-radius: 50%; box-sizing: border-box;
    background: #2f7fd1;
  }
  .me::before {
    left: -8px; top: -8px; width: 16px; height: 16px; opacity: 0.6;
    animation: me-halo 1.5s cubic-bezier(0, 0, 0.5, 1) infinite;
  }
  .me::after {
    left: -9px; top: -9px; width: 18px; height: 18px; border: 2px solid #fff;
  }
  @keyframes me-halo {
    from { transform: scale(1); opacity: 0.6; }
    to { transform: scale(3); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) { .me::before { animation: none; } }`}));
const element = Object.assign(document.createElement('div'), {className: 'me'});

const map = new Map({container: 'map', style, center: start, zoom: 16, attributionControl: {compact: true}});
const followButton = Object.assign(document.createElement('button'), {textContent: 'Follow', hidden: true});
map.getContainer().after(followButton);

let from = start, to = start, since = 0;
let following = true, started = false;
map.once('idle', () => { started = true; });
const trail = [start];
const shown = () => {
  const t = Math.min(1, (performance.now() - since) / 1000);
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
};
setInterval(() => {
  from = shown();
  to = nextPosition();
  since = performance.now();
  trail.push(from);
  if (trail.length > 120) trail.shift();
  map.getSource('me-trail')?.setData({type: 'LineString', coordinates: trail});
}, 1000);
map.on('load', () => {
  map.addSource('route', {type: 'geojson', data: {type: 'LineString', coordinates: [FROM, TO]}});
  map.addLayer({id: 'route', type: 'line', source: 'route', paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]}});
  map.addSource('me-trail', {type: 'geojson', data: {type: 'LineString', coordinates: [start, start]}});
  map.addLayer({id: 'me-trail', type: 'line', source: 'me-trail', layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4}});
});
const marker = new Marker({element}).setLngLat(start).addTo(map);

const frame = () => {
  const lngLat = shown();
  marker.setLngLat(lngLat);
  if (following && started) map.jumpTo({center: lngLat});
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
map.on('dragstart', () => {
  following = false;
  followButton.hidden = false;
});
followButton.onclick = () => {
  following = true;
  followButton.hidden = true;
};
