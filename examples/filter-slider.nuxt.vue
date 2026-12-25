<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const earthquakes = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

// The layer and the legend read the same list: each color starts at a magnitude.
const steps = [
  {from: 0, color: '#f6c85f'},
  {from: 2, color: '#ee8a3c'},
  {from: 4, color: '#d6453d'},
  {from: 6, color: '#7a1733'},
];
const layer = {
  id: 'earthquakes',
  type: 'circle',
  source: 'earthquakes',
  filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
  paint: {
    'circle-color': ['step', ['get', 'mag'], steps[0].color, ...steps.slice(1).flatMap(step => [step.from, step.color])],
    'circle-radius': 5,
    'circle-stroke-color': '#fff',
    'circle-stroke-width': 1,
  },
};

const minimum = ref(0);
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [-103.6, 40.7], zoom: 3}"
      :data="{earthquakes}"
      :layers="[layer]"
      :global-state="{minimum}"
      :attribution="{compact: true}"
    />
  </div>
  <label>Smallest magnitude <input v-model.number="minimum" type="range" min="0" max="7" step="0.5" /></label>
  <p>
    <template v-for="step in steps" :key="step.from">
      <span :style="{color: step.color}"> ● </span>from {{ step.from }}
    </template>
  </p>
</template>
