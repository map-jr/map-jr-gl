<!--
  The box of a recipe whose only form is a Nuxt page with <MapJrImage> (LiveExample.vue). The module for Nuxt renders the image
  when `nuxt generate` prerenders the page, and writes it as a file under /_map-jr/ (#4098). The props below are those of the
  example in examples/, so that the box shows the image that the code makes.
-->
<script setup lang="ts">
defineProps<{id: string}>();
const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC: [number, number] = [-74.0065, 40.7085];
</script>

<template>
  <div class="flex h-130 items-center justify-center overflow-auto bg-(--site-sheet) p-3">
    <!-- The id picks the props, so that a second image example adds a branch here. -->
    <MapJrImage
      v-if="id === 'static-image'"
      :map-style="style"
      :initial-view="{center: NYC, zoom: 13.6}"
      :width="800"
      :height="500"
      alt="Map of Lower Manhattan with Battery Park"
    />
  </div>
</template>
