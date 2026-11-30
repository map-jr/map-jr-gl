<script setup>
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
const projection = ref('equal-earth');
</script>

<template>
  <!-- Equal Earth and equirectangular turn into Mercator between zoom 4 and 8,
       and the globe between zoom 11 and 12. -->
  <MapJr
    :map-style="style"
    :projection="{type: projection}"
    :initial-view="{center: [10, 30], zoom: 1}"
    :controls="[navigation()]"
    :attribution="{compact: true}"
  >
    <select v-model="projection" aria-label="Projection">
      <option v-for="name in projections" :key="name">{{ name }}</option>
    </select>
  </MapJr>
</template>
