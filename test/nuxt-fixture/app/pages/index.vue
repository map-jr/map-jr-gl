<script setup>
// The style has one layer and no request, so that the page does not need a network. `MapJr` and `scaleControl`
// are not imported: the module provides them.
const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]};
const loaded = ref(false);
</script>

<template>
  <div id="frame" style="width: 400px; height: 300px">
    <MapJr :map-style="style" :initial-view="{center: [0, 0], zoom: 2}" :controls="[scaleControl()]" @load="loaded = true" />
  </div>
  <p id="state">{{ loaded ? 'loaded' : 'waiting' }}</p>
</template>
