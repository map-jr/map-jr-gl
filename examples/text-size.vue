<script setup>
// The map fills its parent element, so give the parent a height. The labels follow the reader's default font
// size in the browser: 20 pixels draw them 1.25 times as large as the style's 16. The page's own root font size does
// not count. A line of text below the map has the default font size and names the factor.
import {ref, onMounted, onBeforeUnmount} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const scale = ref(1);
const readout = ref(null);
let observer;
onMounted(() => {
  // The line changes its size when the reader changes the setting. The observer also runs once at the start.
  observer = new ResizeObserver(() => {
    scale.value = parseFloat(getComputedStyle(readout.value).fontSize) / 16;
  });
  observer.observe(readout.value);
});
onBeforeUnmount(() => observer.disconnect());
</script>

<template>
  <MapJr :map-style="style" :initial-view="{center: [-73.9855, 40.758], zoom: 15}" :scale-factor="scale" />
  <!-- `medium` is the reader's default font size, which the page's CSS for `html` does not change. A monospace font
       would make it smaller, so the line names a family. -->
  <p ref="readout" style="font: medium sans-serif">Label scale: {{ scale }}</p>
</template>
