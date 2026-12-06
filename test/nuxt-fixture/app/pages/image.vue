<script setup>
// <MapJrImage>: the server renders the image at the route /_map-jr/<hash>. The style and its one vector tile come from
// the server of test/nuxt.mjs (NUXT_PUBLIC_FIXTURE), so that the page does not need the internet.
const {fixture} = useRuntimeConfig().public;
</script>

<template>
  <MapJrImage :map-style="`${fixture}/style.json`" :initial-view="{center: [-74.0149, 40.7056], zoom: 14}" :width="256" :height="256" alt="Lower Manhattan from the tile of the fixture" />
</template>
