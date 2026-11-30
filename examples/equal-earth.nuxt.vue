<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const projection = ref('equal-earth');
</script>

<template>
  <!-- Equal Earth and equirectangular turn into Mercator between zoom 4 and 8,
       and the globe between zoom 11 and 12. -->
  <MapJr
    :map-style="style"
    :projection="{type: projection}"
    :initial-view="{center: [10, 30], zoom: 1}"
    :controls="[navigationControl()]"
    :attribution="{compact: true}"
  >
    <select v-model="projection" aria-label="Projection">
      <option v-for="name in projections" :key="name">{{ name }}</option>
    </select>
  </MapJr>
</template>
