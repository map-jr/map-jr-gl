<script setup>
// Imports `MapOverlay` itself, next to the `LazyMapJr` of the page /lazy-overlay (#4747).
import {MapOverlay} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <MapOverlay :lng-lat="[0, 0]"><span id="pin">pin</span></MapOverlay>
</template>
