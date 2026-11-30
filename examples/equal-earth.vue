<script setup>
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projection = ref('equal-earth');
</script>

<template>
  <!-- Equal Earth turns into Mercator between zoom 4 and 8. -->
  <MapJr
    :map-style="style"
    :projection="{type: 'equal-earth'}"
    :initial-view="{center: [10, 30], zoom: 1}"
    :controls="[navigation()]"
    :attribution="{compact: true}"
    @projectiontransition="e => projection = e.newProjection"
  >
    <p class="note">Projection: {{ projection }}</p>
  </MapJr>
</template>
