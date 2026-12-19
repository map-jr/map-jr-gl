<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].
// The map fills its parent element, so give the parent a height.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const layers = [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}];

const position = ref([-74.0065, 40.7085]);
const dragging = ref(false);
const data = computed(() => ({dot: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: position.value}}}));

// A press on the dot takes the gesture: with preventDefault(), the map does not pan. The map waits for `features` before it starts a drag.
function press(event) {
  if (!event.features.length) return;
  event.preventDefault();
  dragging.value = true;
}
function move(event) {
  if (dragging.value) position.value = event.lngLat;
}
</script>

<template>
  <!-- A press has the features of the interactive layers under it. -->
  <MapJr
    :map-style="style" :initial-view="{center: position, zoom: 14}" :attribution="{compact: true}"
    :data="data" :layers="layers" :interactive-layers="['dot']"
    @mousedown="press" @touchstart="press" @mousemove="move" @touchmove="move"
    @mouseup="dragging = false" @touchend="dragging = false" @touchcancel="dragging = false"
  >
    <p class="note">{{ dragging ? 'Moving' : 'Drag the dot.' }} It is at {{ position[0].toFixed(5) }}, {{ position[1].toFixed(5) }}</p>
  </MapJr>
</template>
