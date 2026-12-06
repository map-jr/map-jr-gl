<script setup>
// Like ssr.vue, with `LazyMapJr`: the code of the map loads when the element is visible.
const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]};
const loaded = ref(false);
</script>

<template>
  <div id="frame" style="width: 400px; height: 300px">
    <LazyMapJr ssr hydrate-on-visible :map-style="style" :initial-view="{center: [0, 0], zoom: 2}" :controls="[scaleControl()]" @load="loaded = true" />
  </div>
  <p id="state">{{ loaded ? 'loaded' : 'waiting' }}</p>
</template>
