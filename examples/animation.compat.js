// The module script of a page that has <div id="map" style="height: 500px"></div>. The map follows a location dot
// with a pulsing halo. Below the map, it adds a button "Follow", which is shown after a drag ends the follow.
// The compat entry has no `animations`, `live` sources or `follow`, so the page changes the halo, the dot, its trail and
// the camera in each frame, as with MapLibre GL JS.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated GPS: a car that drives up FDR Drive and back, with a new position each second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  // `t` goes from 0 to 1 in STEPS seconds, and back to 0.
  const t = 1 - Math.abs(step++ % (2 * STEPS) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};
const located = lngLat => ({type: 'Feature', id: 'me', properties: {}, geometry: {type: 'Point', coordinates: lngLat}});

const start = nextPosition();
const map = new Map({container: 'map', style, center: start, zoom: 16, attributionControl: {compact: true}});
const followButton = Object.assign(document.createElement('button'), {textContent: 'Follow', hidden: true});
map.getContainer().after(followButton);

// The dot glides from its last position (`from`) to the new one (`to`) in one second, from the time `since`.
let from = start, to = start, since = 0;
let following = true;
// The trail: the last 120 places where a glide started, and the dot.
const trail = [start];
const shown = () => {
  const t = Math.min(1, (performance.now() - since) / 1000);
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
};
setInterval(() => {
  from = shown();
  to = nextPosition();
  trail.push(from);
  if (trail.length > 120) trail.shift();
  since = performance.now();
}, 1000);
// The halo does not pulse when the user asks for reduced motion.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

const frame = now => {
  const lngLat = shown();
  map.getSource('me').setData(located(lngLat));
  map.getSource('me-trail').setData({type: 'LineString', coordinates: [...trail, lngLat]});
  if (following) map.jumpTo({center: lngLat});
  if (!reduced.matches) {
    // The halo grows from 8 to 24 pixels and fades out in 1.5 seconds, and starts again (ease-out).
    const t = 1 - (1 - (now % 1500) / 1500) ** 2;
    map.setPaintProperty('me-halo', 'circle-radius', 8 + 16 * t);
    map.setPaintProperty('me-halo', 'circle-opacity', 0.6 * (1 - t));
  }
  requestAnimationFrame(frame);
};

map.on('load', () => {
  map.addSource('me', {type: 'geojson', data: located(start)});
  map.addSource('me-trail', {type: 'geojson', data: {type: 'LineString', coordinates: [start, start]}});
  map.addLayer({id: 'me-trail', type: 'line', source: 'me-trail', layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4}});
  map.addLayer({id: 'me-halo', type: 'circle', source: 'me', paint: {'circle-radius': 8, 'circle-opacity': 0.6, 'circle-color': '#2f7fd1'}});
  map.addLayer({id: 'me-dot', type: 'circle', source: 'me',
    paint: {'circle-radius': 7, 'circle-color': '#2f7fd1', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff'}});
  requestAnimationFrame(frame);
});
// A drag ends the follow.
map.on('dragstart', () => {
  following = false;
  followButton.hidden = false;
});
followButton.onclick = () => {
  following = true;
  followButton.hidden = true;
};
