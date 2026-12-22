// The map fills its parent element, so give the parent a height.
import {useEffect, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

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
const start = nextPosition();

export default function Animation() {
  const [here, setHere] = useState(() => located(start)), [following, setFollowing] = useState(true);
  useEffect(() => {
    const timer = setInterval(() => setHere(located(nextPosition())), 1000);
    return () => clearInterval(timer);
  }, []);
  return <>
    <MapJr mapStyle={style} initialView={{center: start, zoom: 16}} sources={sources} layers={layers} animations={animations}
      data={{me: here, route}} follow={following ? FOLLOW : null} attribution={{compact: true}} onFollowEnd={() => setFollowing(false)} />
    {!following && <button onClick={() => setFollowing(true)}>Follow</button>}
  </>;
}
