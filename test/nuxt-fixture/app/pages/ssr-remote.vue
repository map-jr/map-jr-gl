<script setup>
// The server renders the first view of a style from a URL, which test/nuxt.mjs gives in the query (#3393).
const style = String(useRoute().query.style);
</script>

<template>
  <div id="frame" style="width: 400px; height: 300px">
    <MapJr ssr :map-style="style" :initial-view="{center: [0, 0], zoom: 2}" />
  </div>
</template>
