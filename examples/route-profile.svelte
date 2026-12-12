<script>
  // The map shows a route, and a line of text below it has the elevation profile of the route and the highest peaks
  // near it. Both queries need no map.
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {queryElevation, querySource} from '@map-jr/map-jr-gl';

  const dem = {
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    maxzoom: 12,
    tileSize: 512,
    attribution: '© Mapterhorn',
  };
  // The vector tiles of the style, with the attribution as plain text. The option of the source wins over the TileJSON's.
  const places = {url: 'https://tiles.openfreemap.org/planet', attribution: '© OpenStreetMap contributors'};
  const route = {type: 'LineString', coordinates: [[7.6, 46.0], [7.66, 45.99], [7.75, 45.98]]};
  // The rectangle of the route and 0.02 degrees around it: [west, south, east, north].
  const around = [7.58, 45.96, 7.77, 46.02];

  // The profile as a row of 40 bars, from the lowest height of the route to the highest.
  const bars = '▁▂▃▄▅▆▇█';
  const spark = profile => {
    const heights = profile.positions.map(p => p[2] ?? 0), low = Math.min(...heights), span = Math.max(...heights) - low || 1;
    return Array.from({length: 40}, (_, i) => bars[Math.round(((heights[Math.round((i * (heights.length - 1)) / 39)] - low) / span) * 7)]).join('');
  };
  // The line of text: the length, the climb, the profile, the highest peaks near the route and the attributions.
  const summary = (profile, peaks) => {
    const names = peaks.filter(f => f.properties.name).sort((a, b) => b.properties.ele - a.properties.ele).slice(0, 5)
      .map(f => `${f.properties.name} (${f.properties.ele} m)`);
    return `${(profile.distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(profile.ascent)} m up, ${Math.round(profile.descent)} m down. ` +
      `${spark(profile)} Peaks near the route: ${names.join(', ') || 'none'}. ${[...profile.attribution, ...peaks.attribution].join(', ')}`;
  };

  let text = $state('');
  // The signal stops the requests when the component goes away first.
  $effect(() => {
    const ac = new AbortController();
    Promise.all([
      // One sample at each vertex and every 50 m between them, and the peaks in the rectangle around the route at zoom 11.
      queryElevation(dem, route, {spacing: 50, signal: ac.signal}),
      querySource(places, around, {zoom: 11, sourceLayers: ['mountain_peak'], signal: ac.signal}),
    ]).then(([profile, peaks]) => { text = summary(profile, peaks); }, () => {});
    return () => ac.abort();
  });

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [7.675, 45.99], zoom: 11.5},
    // A key of `data` makes a GeoJSON source with that id.
    data: {route: {type: 'Feature', properties: {}, geometry: route}},
    layers: [{id: 'route', type: 'line', source: 'route', paint: {'line-color': '#c04020', 'line-width': 4}}],
    attribution: {compact: true},
  };
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<p>{text}</p>
