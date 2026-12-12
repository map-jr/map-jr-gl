// The module script of a page that has <p id="profile"></p> and <svg width="600" height="160"><polyline
// id="line" fill="none" stroke="#c04020" stroke-width="2"/></svg>.
// It reads the heights along a route from the elevation tiles of a raster-dem source, with no map, and draws them.
// The compat entry has no such function (MapLibre GL JS has none): a page that uses the compat entry imports it from
// the main entry, which shares its files with the compat entry.
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
const route = {type: 'LineString', coordinates: [[7.6, 46.0], [7.66, 45.99], [7.75, 45.98]]};

// One sample at each vertex and every 50 m between them. `distances` is the length from the start in meters.
const profile = await queryElevation(dem, route, {spacing: 50});
const heights = profile.positions.map(p => p[2] ?? 0), low = Math.min(...heights);
const span = Math.max(...heights) - low || 1;
const total = profile.distances.at(-1);
const points = profile.distances.map((d, i) => `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`);
document.getElementById('line').setAttribute('points', points.join(' '));
// A page that shows the result shows the attribution of the source.
document.getElementById('profile').textContent =
  `${(total / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ${profile.attribution.join(', ')}`;
