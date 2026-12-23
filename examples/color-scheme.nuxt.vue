<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const controls = [navigationControl(), colorSchemeControl()];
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
