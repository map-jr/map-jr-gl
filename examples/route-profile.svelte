<script>
  // The profile of the heights along a route, read from the elevation tiles of a raster-dem source, with no map.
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
  const profile = queryElevation(dem, route, {spacing: 50});

  const points = p => {
    const heights = p.positions.map(q => q[2] ?? 0), low = Math.min(...heights), span = Math.max(...heights) - low || 1;
    const total = p.distances.at(-1);
    return p.distances.map((d, i) => `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`).join(' ');
  };
</script>

{#await profile then p}
  <svg width="600" height="160"><polyline fill="none" stroke="#c04020" stroke-width="2" points={points(p)} /></svg>
  <!-- A page that shows the result shows the attribution of the source. -->
  <p>
    {(p.distances.at(-1) / 1000).toFixed(1)} km,
    {Math.round(p.ascent)} m up, {Math.round(p.descent)} m down.
    {p.attribution.join(', ')}
  </p>
{/await}
