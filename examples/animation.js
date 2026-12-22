// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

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
const located = lngLat => ({type: 'Feature', id: 'me', properties: {}, geometry: {type: 'Point', coordinates: lngLat}});

const route = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [FROM, TO]}};

const sources = {me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}}};
const layers = [
  {id: 'route', type: 'line', source: 'route', paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]}},
  {id: 'me-trail', type: 'line', source: 'me', layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4}},
  {id: 'me-halo', type: 'circle', source: 'me', paint: {'circle-color': '#2f7fd1'}},
  {id: 'me-dot', type: 'circle', source: 'me',
    paint: {'circle-radius': 7, 'circle-color': '#2f7fd1', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff'}},
];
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
