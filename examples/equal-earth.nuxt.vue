<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].
// The map fills its parent element, so give the parent a height.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projection = ref('equal-earth');
</script>

<template>
  <!-- Equal Earth turns into Mercator between zoom 4 and 8. -->
  <MapJr
    :map-style="style"
    :projection="{type: 'equal-earth'}"
    :initial-view="{center: [10, 30], zoom: 1}"
    :controls="[navigationControl()]"
    :attribution="{compact: true}"
    @projectiontransition="e => projection = e.newProjection"
  >
    <p class="note">Projection: {{ projection }}</p>
  </MapJr>
</template>
