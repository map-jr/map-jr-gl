<!-- A page that imports `createMap` itself: its head has no preload link for the worker file and its parts (#5133). -->
<script setup lang="ts">
import {createMap} from '@map-jr/map-jr-gl';

const container = ref<HTMLElement>(), state = ref('waiting');
onMounted(() => {
  const map = createMap(container.value!, {
    style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]},
    initialView: {center: [0, 0], zoom: 1},
  });
  map.state.subscribe(s => s.loaded, loaded => { if (loaded) state.value = 'loaded'; });
});
</script>

<template>
  <div>
    <div id="frame"><div ref="container" style="height: 300px" /></div>
    <p id="state">{{ state }}</p>
  </div>
</template>
