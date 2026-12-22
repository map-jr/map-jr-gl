<script setup>
import {ref} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const position = ref(NYC);
const moving = ref(false);

function move(lngLat, dragging) {
  position.value = lngLat;
  moving.value = dragging;
}
</script>

<template>
  <div style="height: 400px">
    <MapJr :map-style="style" :initial-view="{center: NYC, zoom: 14}" :attribution="{compact: true}">
      <MapOverlay :lng-lat="position" anchor="bottom" color="#d6453d" draggable @drag="move($event, true)" @dragend="move($event, false)" />
    </MapJr>
  </div>
  <p>{{ moving ? 'Moving:' : 'Drag the pin. It is at' }} {{ position[0].toFixed(5) }}, {{ position[1].toFixed(5) }}</p>
</template>
