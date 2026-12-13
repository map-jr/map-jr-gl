// The module script of a page that has <div id="map" style="height: 500px"></div>. The map follows a location dot
// with a pulsing halo. Below the map, it adds a button "Follow", which is shown after a drag ends the follow.
// The compat entry has no `animations`, `live` sources or `follow`, so the page draws the dot as a Marker, moves it in
// each frame and moves the camera when the dot leaves the middle of the map, as with MapLibre GL JS. A GeoJSON source
// that changes in each frame would load its tiles again each time, and `map.loaded()` would never be true. For the same
// reason, the trail behind the dot is a line that the page sets again once a second, not in each frame.
import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';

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

const start = nextPosition();
// The marker element is a dot with a halo. The CSS animation grows the halo from 8 to 24 pixels (the scale 1 to 3 of a
// circle of 8 pixels of radius) and fades it out in 1.5 seconds, and it stops when the user asks for reduced motion.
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

// The dot glides from its last position (`from`) to the new one (`to`) in one second, from the time `since`.
let from = start, to = start, since = 0;
let following = true;
// The trail: the last 120 places where a glide started. Its line ends where the last glide started, so the dot is ahead.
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
  // One call of setData a second, not one in each frame.
  map.getSource('me-trail')?.setData({type: 'LineString', coordinates: trail});
}, 1000);
map.on('load', () => {
  map.addSource('me-trail', {type: 'geojson', data: {type: 'LineString', coordinates: [start, start]}});
  map.addLayer({id: 'me-trail', type: 'line', source: 'me-trail', layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4}});
});
const marker = new Marker({element}).setLngLat(start).addTo(map);

const frame = () => {
  const lngLat = shown();
  marker.setLngLat(lngLat);
  if (following) {
    // The camera moves only when the dot is more than 80 pixels from the center. Each move of the camera makes the map
    // wait for its tiles again, so a move in every frame would keep `map.loaded()` false.
    const at = map.project(lngLat), box = map.getContainer();
    if (Math.hypot(at.x - box.clientWidth / 2, at.y - box.clientHeight / 2) > 80) map.jumpTo({center: lngLat});
  }
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
// A drag ends the follow.
map.on('dragstart', () => {
  following = false;
  followButton.hidden = false;
});
followButton.onclick = () => {
  following = true;
  followButton.hidden = true;
};
