<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, colorScheme} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const controls = [navigation(), colorScheme()];
const scheme = ref('auto');
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
      :controls="controls"
      :attribution="{compact: true}"
      v-model:color-scheme="scheme"
    />
  </div>
  <p>Scheme: {{ scheme }}</p>
</template>
