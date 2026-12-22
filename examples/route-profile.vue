<script setup>
// The map fills its parent element, so give the parent a height.
import {onMounted, shallowRef} from 'vue';
import {queryElevation} from '@map-jr/map-jr-gl';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const elevation = {
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
};
const route = {type: 'LineString', coordinates: [[7.6, 46.0], [7.66, 45.99], [7.75, 45.98]]};
const data = {route: {type: 'Feature', properties: {}, geometry: route}};
const layers = [{id: 'route', type: 'line', source: 'route', paint: {'line-color': '#c04020', 'line-width': 4}}];

// The points of the chart, in a box of 100 by 30.
const chart = ({positions, distances}) => {
  const heights = positions.map(position => position[2]);
  const low = Math.min(...heights), high = Math.max(...heights);
  const line = heights.map((height, i) => `${100 * distances[i] / distances.at(-1)},${28 - 26 * (height - low) / (high - low)}`);
  return `0,30 ${line.join(' ')} 100,30`;
};
const summary = ({distances, ascent, descent}) =>
  `${(distances.at(-1) / 1000).toFixed(1)} km, ${Math.round(ascent)} m up, ${Math.round(descent)} m down. Elevation: © Mapterhorn`;

const profile = shallowRef();
onMounted(async () => {
  profile.value = await queryElevation(elevation, route, {spacing: 50});
});
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [7.675, 45.99], zoom: 11.5}"
    :data="data"
    :layers="layers"
    :attribution="{compact: true}"
  />
  <svg viewBox="0 0 100 30" width="100%" height="90" preserveAspectRatio="none">
    <polygon v-if="profile" :points="chart(profile)" fill="#c04020" />
  </svg>
  <p>{{ profile && summary(profile) }}</p>
</template>
