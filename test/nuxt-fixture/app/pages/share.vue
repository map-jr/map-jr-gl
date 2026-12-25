<script setup>
// The code of "Share a view by link" in docs/guide/server-rendering.md (#5333), with a style that needs no network and a
// box that is larger than the image of the server.
const route = useRoute();
const router = useRouter();
const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]};
const map = useTemplateRef('map');

const [zoom, lat, lng] = String(route.query.map).split('/').map(Number);
const view = ref(
  Number.isFinite(zoom + lat + lng)
    ? {center: [lng, lat], zoom}
    : {center: [-73.995, 40.72], zoom: 11.5},
);

function save() {
  const {center, zoom} = view.value;
  const map = [zoom.toFixed(2), center[1].toFixed(5), center[0].toFixed(5)];
  router.replace({query: {...route.query, map: map.join('/')}});
}
</script>

<template>
  <div style="width: 1200px; height: 700px">
    <MapJr ref="map" v-model:view="view" ssr :map-style="style" @moveend="save" />
  </div>
  <p id="view">{{ [view.zoom, view.center[1], view.center[0]].map(v => +v.toFixed(5)).join('/') }}</p>
  <button id="go" @click="map.moveTo({center: [13.4, 52.5], zoom: 6.25})">Go</button>
</template>
