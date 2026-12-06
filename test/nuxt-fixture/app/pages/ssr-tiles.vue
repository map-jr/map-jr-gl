<script setup>
// Like ssr-remote.vue. The server writes the number of URLs that the event `tiles` gave into a meta tag of the head (#3394).
const style = String(useRoute().query.style);
const tiles = ref([]);
useHead({meta: [{name: 'map-jr-tiles', content: computed(() => String(tiles.value.length))}]});
</script>

<template>
  <div id="frame" style="width: 400px; height: 300px">
    <MapJr ssr :map-style="style" :initial-view="{center: [0, 0], zoom: 2}" @tiles="tiles = $event" />
  </div>
</template>
