<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const NYC = [-74.0065, 40.7085];
const renderer = ref(null);
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: NYC, zoom: 13.6}"
      :controls="[navigationControl(), scaleControl({position: 'bottom-left'}), fullscreenControl({position: 'top-left'})]"
      :attribution="{compact: true}"
      @load="map => renderer = map.state.get().renderer"
    />
  </div>
  <p>{{ renderer ? `${renderer} rendering` : 'Starting' }}</p>
</template>
