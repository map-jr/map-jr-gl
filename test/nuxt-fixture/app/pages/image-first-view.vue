<script setup>
// <MapJrImage> draws the style as the map does, and the prop `first-view` applies `map-jr:first-view` of the style, which hides
// the red roads of the style of test/nuxt.mjs (#4577).
const {fixture} = useRuntimeConfig().public;
const view = {center: [-74.0149, 40.7056], zoom: 14};
</script>

<template>
  <MapJrImage :map-style="`${fixture}/style.json`" :initial-view="view" :width="256" :height="256" format="png" :pixel-ratios="[1]" alt="Lower Manhattan with its roads" />
  <MapJrImage :map-style="`${fixture}/style.json`" :initial-view="view" :width="256" :height="256" format="png" :pixel-ratios="[1]" first-view alt="Lower Manhattan without its roads" />
</template>
