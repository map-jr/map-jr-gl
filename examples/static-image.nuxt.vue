<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'], and which has the package @takumi-rs/core.
// The server renders the map as a JPEG at 1x and 2x, and the page loads no map code.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
</script>

<template>
  <MapJrImage
    :map-style="style"
    :initial-view="{center: NYC, zoom: 13.6}"
    :width="800"
    :height="500"
    alt="Map of Lower Manhattan with Battery Park"
  />
</template>
