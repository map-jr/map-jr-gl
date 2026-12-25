<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].

const map = useTemplateRef('map');
const print = () => window.print();

async function save() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await map.value.toBlob());
  link.download = 'map.png';
  link.click();
}
</script>

<template>
  <div style="height: 500px">
    <MapJr ref="map" map-style="https://styles.map-jr.org/1/elevation-zero.json" :initial-view="{center: [7.45, 46.948], zoom: 13}" />
  </div>
  <button @click="print">Print</button>
  <button @click="save">Save as an image</button>
</template>

<style scoped>
@media print {
  button {
    display: none;
  }
}
</style>
