<script setup>
// <MapJrImage> with a projection: the server log has no message (#5373).
const {fixture} = useRuntimeConfig().public;
</script>

<template>
  <MapJrImage :map-style="`${fixture}/style.json`" :initial-view="{center: [-74.0149, 40.7056], zoom: 14}" :projection="{type: 'globe'}" :width="256" :height="256" alt="Lower Manhattan on the globe" />
</template>
