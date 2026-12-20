<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].
// The map fills its parent element, so give the parent a height.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
// The third coordinate of each point is its height in meters.
const track = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-73.874, 40.777, 0], [-73.861, 40.785, 150], [-73.846, 40.795, 400], [-73.832, 40.81, 700], [-73.822, 40.83, 1000], [-73.821, 40.85, 1300], [-73.83, 40.87, 1600]]}};
const plane = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [-73.83, 40.87, 1600]}};
// With heightMode 'absolute', the line and circle layers of the source draw each point at its third coordinate above sea
// level. The source "shadow" has no heightMode, so the same line lies on the ground.
const sources = {flight: {type: 'geojson', heightMode: 'absolute'}};
const data = {flight: {type: 'FeatureCollection', features: [track, plane]}, shadow: track};
const layers = [
  {id: 'shadow', type: 'line', source: 'shadow', paint: {'line-color': '#000', 'line-opacity': 0.3, 'line-width': 3}},
  {id: 'track', type: 'line', source: 'flight', layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': '#e55e5e', 'line-width': 4}},
  {id: 'plane', type: 'circle', source: 'flight', filter: ['==', ['geometry-type'], 'Point'], paint: {'circle-radius': 7, 'circle-color': '#e55e5e', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2}},
];
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-73.85, 40.82], zoom: 11.5, pitch: 60, bearing: -20}"
    :sources="sources"
    :data="data"
    :layers="layers"
    :attribution="{compact: true}"
  />
</template>
