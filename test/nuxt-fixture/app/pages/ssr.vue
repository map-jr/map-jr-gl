<script setup>
// Like index.vue, with the prop `ssr`: the server renders the first view as SVG into the page.
const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]};
const loaded = ref(false);
</script>

<template>
  <div id="frame" style="width: 400px; height: 300px">
    <MapJr ssr :map-style="style" :initial-view="{center: [0, 0], zoom: 2}" :controls="[scaleControl()]" @load="loaded = true" />
  </div>
  <p id="state">{{ loaded ? 'loaded' : 'waiting' }}</p>
</template>
