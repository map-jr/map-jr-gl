<script setup>
// `LazyMapJr` with a component that imports `MapOverlay` from `@map-jr/map-jr-gl/vue`: the build prints no
// INEFFECTIVE_DYNAMIC_IMPORT for the files of the package, and the map loads with its overlay (#4747).
const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]};
const loaded = ref(false);
</script>

<template>
  <div id="frame" style="width: 400px; height: 300px">
    <LazyMapJr hydrate-on-visible :map-style="style" :initial-view="{center: [0, 0], zoom: 2}" @load="loaded = true"><OverlayPin /></LazyMapJr>
  </div>
  <p id="state">{{ loaded ? 'loaded' : 'waiting' }}</p>
</template>
