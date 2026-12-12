<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt']. The server reads the heights
// along a route when it renders the page, and the page arrives with the profile: in Node, the built-in decoder reads the
// WebP tiles of this source.
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  maxzoom: 12,
  tileSize: 512,
  attribution: '© Mapterhorn',
};
const route = {type: 'LineString', coordinates: [[7.6, 46.0], [7.66, 45.99], [7.75, 45.98]]};

// One sample at each vertex and every 50 m between them. `distances` is the length from the start in meters. The
// page keeps the fields that it shows: the errors of single tiles do not go into the payload of the page.
const {data: profile} = await useAsyncData('profile', async () => {
  const {positions, distances, ascent, descent, attribution} = await queryElevation(dem, route, {spacing: 50});
  return {positions, distances, ascent, descent, attribution};
});

const points = p => {
  const heights = p.positions.map(q => q[2] ?? 0), low = Math.min(...heights), span = Math.max(...heights) - low || 1;
  const total = p.distances.at(-1);
  return p.distances.map((d, i) => `${(d / total) * 600},${150 - ((heights[i] - low) / span) * 140}`).join(' ');
};
</script>

<template>
  <div v-if="profile">
    <svg width="600" height="160"><polyline fill="none" stroke="#c04020" stroke-width="2" :points="points(profile)" /></svg>
    <!-- A page that shows the result shows the attribution of the source. -->
    <p>
      {{ (profile.distances.at(-1) / 1000).toFixed(1) }} km, {{ Math.round(profile.ascent) }} m up,
      {{ Math.round(profile.descent) }} m down. {{ profile.attribution.join(', ') }}
    </p>
  </div>
</template>
