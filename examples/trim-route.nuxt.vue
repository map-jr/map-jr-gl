<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].
// The map fills its parent element, so give the parent a height.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const route = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-74.0134, 40.7033], [-74.0105, 40.7048], [-74.0079, 40.7061], [-74.0062, 40.7092], [-74.0041, 40.7119], [-74.0012, 40.7131], [-73.9985, 40.7108], [-73.9969, 40.7061]]}};
// A key of `data` makes a GeoJSON source with that id.
const data = {route};
const progress = ref(1);
// `line-progress` is the distance along the line from 0 to 1. The step draws the line up to `progress` and nothing after it.
const layers = computed(() => [{
  id: 'route',
  type: 'line',
  source: 'route',
  layout: {'line-cap': 'round', 'line-join': 'round'},
  paint: {'line-width': 6, 'line-gradient': ['step', ['line-progress'], '#3887be', progress.value, 'rgba(0, 0, 0, 0)']},
}]);
</script>

<template>
  <!-- A new stop changes only the paint of the layer. The map does not build the tiles of the source again. -->
  <MapJr
    :map-style="style"
    :initial-view="{center: [-74.0052, 40.7082], zoom: 13.6}"
    :data="data"
    :layers="layers"
    :attribution="{compact: true}"
  />
  <input v-model.number="progress" type="range" min="0" max="1" step="0.01" aria-label="Progress" />
</template>
