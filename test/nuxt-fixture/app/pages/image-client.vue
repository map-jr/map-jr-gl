<script setup>
// <MapJrImage> with options that no server render writes: test/nuxt.mjs never requests this page from the server, and reaches it
// from /image-nav in the browser. The route answers 404 for its hash, so the component draws a map with `interactive: false`.
const {fixture} = useRuntimeConfig().public;
</script>

<template>
  <MapJrImage :map-style="`${fixture}/style.json`" :initial-view="{center: [-74.0149, 40.7056], zoom: 14}" :width="240" :height="180" alt="Lower Manhattan, drawn in the browser" />
</template>
