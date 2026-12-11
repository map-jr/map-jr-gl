<script setup>
// The map fills its parent element, so give the parent a height. The labels follow the root font size of the
// page: 20 pixels draw them 1.25 times as large as the style's 16. A line of text below the map has that font size
// and names the factor.
import {ref, onMounted, onBeforeUnmount} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const scale = ref(1);
const readout = ref(null);
let observer;
onMounted(() => {
  // The line changes its size when the root font size changes. The observer also runs once at the start.
  observer = new ResizeObserver(() => {
    scale.value = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  });
  observer.observe(readout.value);
});
onBeforeUnmount(() => observer.disconnect());
</script>

<template>
  <MapJr :map-style="style" :initial-view="{center: [-73.9855, 40.758], zoom: 15}" :scale-factor="scale" />
  <!-- `1rem` is the root font size, which follows the browser's default font size unless the page's CSS sets it. -->
  <p ref="readout" style="font-size: 1rem">Label scale: {{ scale }}</p>
</template>
