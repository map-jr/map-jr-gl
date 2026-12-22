<script setup>
// The map fills its parent element, so give the parent a height.
import {onMounted, ref, shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, custom} from '@map-jr/map-jr-gl/controls';

const styles = ['elevation-zero', 'openfreemap-positron', 'openfreemap-dark'];
const current = ref(0);
// The server has no `document`, so the browser creates the element.
const corner = shallowRef(null);
const controls = shallowRef([navigation()]);
onMounted(() => {
  corner.value = document.createElement('div');
  controls.value = [navigation(), custom({key: 'next-style', position: 'top-left', element: corner.value})];
});
</script>

<template>
  <MapJr :map-style="`https://styles.map-jr.org/1/${styles[current]}.json`" :initial-view="{center: [-74.0065, 40.7085], zoom: 13}"
    :controls="controls" :attribution="{compact: true}" />
  <p>Style: {{ styles[current] }}</p>
  <Teleport v-if="corner" :to="corner">
    <button style="padding:6px 12px;border:0;border-radius:16px;background:#fff;color:#222;font:13px system-ui,sans-serif;box-shadow:0 1px 4px #0004;cursor:pointer" @click="current = (current + 1) % styles.length">Next style</button>
  </Teleport>
</template>
