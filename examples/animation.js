// The module script of a page that has <div id="map" style="height: 500px"></div>. The map follows a location dot
// with a pulsing halo. Below the map, it adds a button "Follow", which is shown after a drag ends the follow.
import {createMap} from '@map-jr/map-jr-gl';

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
// The position as a GeoJSON point. The map knows it as the same point because it keeps its `id`.
const located = lngLat => ({type: 'Feature', id: 'me', properties: {}, geometry: {type: 'Point', coordinates: lngLat}});

// The road of the car, with dashes that move toward its end.
const route = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [FROM, TO]}};

// A point of a `live` source glides from its last position to a new one in `glide` milliseconds, and `trail`
// keeps its last 120 positions (two minutes here) as a line, which ends at the point in every frame.
const sources = {me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}}};
const layers = [
  // The dashed line of the road, under the trail.
  {id: 'route', type: 'line', source: 'route', paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]}},
  // A line layer on the live source draws the trail.
  {id: 'me-trail', type: 'line', source: 'me', layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4}},
  {id: 'me-halo', type: 'circle', source: 'me', paint: {'circle-color': '#2f7fd1'}},
  {id: 'me-dot', type: 'circle', source: 'me',
    paint: {'circle-radius': 7, 'circle-color': '#2f7fd1', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff'}},
];
// The halo grows from 8 to 24 pixels and fades out in 1.5 seconds, and starts again. The dashes of the road move by one
// period (3 + 4 line widths) each second, so the loop has no jump.
const animations = [
  {layer: 'me-halo', paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]}, duration: 1500, easing: 'ease-out'},
  {layer: 'route', paint: {'line-dash-offset': [0, 7]}, duration: 1000},
];
const FOLLOW = {source: 'me', id: 'me'};

const container = document.getElementById('map');
const followButton = Object.assign(document.createElement('button'), {textContent: 'Follow', hidden: true});
container.after(followButton);

const start = nextPosition();
const map = createMap(container, {
  style,
  initialView: {center: start, zoom: 16},
  attribution: {compact: true},
  sources,
  layers,
  animations,
  data: {me: located(start), route},
  follow: FOLLOW,
  // A drag, or `moveTo` with `center` or `bounds`, ends the follow. The map does not follow the dot again while
  // `follow` stays the same, so the page removes it here.
  onFollowEnd: () => {
    map.patch({follow: null});
    followButton.hidden = false;
  },
});

followButton.onclick = () => {
  map.patch({follow: FOLLOW});
  followButton.hidden = true;
};
setInterval(() => map.patch({data: {me: located(nextPosition()), route}}), 1000);
