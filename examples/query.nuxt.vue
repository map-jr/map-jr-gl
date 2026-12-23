<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].

// The template ref has the methods of the map.
const map = useTemplateRef('map');
const answer = ref('Click the map to list what is there.');
let clicks = 0;

async function query(event) {
  const click = ++clicks;
  const features = await map.value.queryFeatures(event.point, {radius: 8});
  if (click !== clicks) return; // a newer click is waiting for its answer
  const list = features.map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim()).join(', ');
  answer.value = `${features.length} features within 8 pixels: ${list}`;
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 16.2}"
      cursor="crosshair"
      @click="query"
    />
  </div>
  <p>{{ answer }}</p>
</template>
