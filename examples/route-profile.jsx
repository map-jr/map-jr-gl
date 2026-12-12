// The profile of the heights along a route, read from the elevation tiles of a raster-dem source, with no map.
import {useEffect, useState} from 'react';
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
const route = {type: 'LineString', coordinates: [[7.6, 46.0], [7.66, 45.99], [7.75, 45.98]]};

const points = p => {
  const heights = p.positions.map(q => q[2] ?? 0), low = Math.min(...heights), span = Math.max(...heights) - low || 1;
  const total = p.distances.at(-1);
  return p.distances.map((d, i) => `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`).join(' ');
};

export default function RouteProfile() {
  const [profile, setProfile] = useState(null);
  // One sample at each vertex and every 50 m between them. `distances` is the length from the start in meters. The
  // signal stops the requests when the component goes away first.
  useEffect(() => {
    const ac = new AbortController();
    queryElevation(dem, route, {spacing: 50, signal: ac.signal}).then(setProfile, () => {});
    return () => ac.abort();
  }, []);
  if (!profile) return null;
  const km = (profile.distances.at(-1) / 1000).toFixed(1);
  const up = Math.round(profile.ascent), down = Math.round(profile.descent);
  const climb = `${up} m up, ${down} m down`;
  return (
    <div>
      <svg width="600" height="160"><polyline fill="none" stroke="#c04020" strokeWidth="2" points={points(profile)} /></svg>
      {/* A page that shows the result shows the attribution of the source. */}
      <p>{km} km, {climb}. {profile.attribution.join(', ')}</p>
    </div>
  );
}
