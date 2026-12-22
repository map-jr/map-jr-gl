<script setup>
// The map fills its parent element, so give the parent a height.
import {computed, ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const layers = [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}];
const interactiveLayers = [{layer: 'dot', draggable: true}];

const position = ref([-74.0065, 40.7085]);
const dragging = ref(false);
const data = computed(() => ({dot: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: position.value}}}));

// The map reports the drag, and this code moves the dot.
function drag(event) {
  position.value = event.lngLat;
  dragging.value = event.phase !== 'end';
}
</script>

<template>
  <MapJr
    :map-style="style" :initial-view="{center: position, zoom: 14}" :attribution="{compact: true}"
    :data="data" :layers="layers" :interactive-layers="interactiveLayers" @featuredrag="drag"
  >
    <p class="note">{{ dragging ? 'Moving' : 'Drag the dot.' }} It is at {{ position[0].toFixed(5) }}, {{ position[1].toFixed(5) }}</p>
  </MapJr>
</template>
