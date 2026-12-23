<!--
  The settings of a style of Map Jr.: the color scheme, and a control for each property of the global state that the
  style reads (`reads`). The panel of the home page (components/home/HomeDemo.vue) and the demo of /styles
  (StyleDemo.vue) use it. `state` is the reactive object of the
  parent, which the controls change in place.
-->
<script setup lang="ts">
import {languageChoices, type SceneState} from '~/utils/home-scenes';

const {state} = defineProps<{reads: (key: string) => boolean; state: Pick<SceneState, 'language' | 'unit' | 'relief' | 'contours' | 'imagery' | 'overlay'>}>();
const scheme = defineModel<'light' | 'dark'>('scheme', {required: true});
const row = 'grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2';
const rowLabel = 'label-text text-muted';
</script>

<template>
  <div v-if="reads('color-scheme')" :class="row" data-setting="color-scheme">
    <span :class="rowLabel">Colors</span>
    <SegmentedControl v-model="scheme" :items="[{value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}]" label="Color scheme of the map" />
  </div>
  <div v-if="reads('language')" :class="row" data-setting="language">
    <span :class="rowLabel">Language</span>
    <USelect :items="languageChoices.map(item => ({...item, value: item.value || 'default'}))" size="xs" class="w-36 rounded-full" aria-label="Language of the names" :model-value="state.language || 'default'" @update:model-value="state.language = $event === 'default' ? '' : String($event)" />
  </div>
  <div v-if="reads('imagery')" :class="row" data-setting="imagery">
    <span :class="rowLabel">Imagery</span>
    <SegmentedControl v-model="state.imagery" :items="[{value: 'day', label: 'Day'}, {value: 'night', label: 'Night'}, {value: 'auto', label: 'Auto', title: 'Day in the light scheme, night in the dark one'}]" label="Imagery" />
  </div>
  <div v-if="reads('overlay')" :class="row" data-setting="overlay">
    <span :class="rowLabel">Overlay</span>
    <SegmentedControl v-model="state.overlay" :items="[{value: 'radar', label: 'Radar'}, {value: 'atlas', label: 'Atlas'}, {value: 'none', label: 'None'}]" label="Overlay" />
  </div>
  <div v-if="reads('relief')" :class="row" data-setting="relief">
    <span :class="rowLabel">Relief</span>
    <USwitch v-model="state.relief" size="sm" aria-label="Relief" />
  </div>
  <div v-if="reads('contours')" :class="row" data-setting="contours">
    <span :class="rowLabel">Contours</span>
    <USwitch v-model="state.contours" size="sm" :disabled="!state.relief" aria-label="Contour lines" />
  </div>
  <div v-if="reads('elevation-unit')" :class="row" data-setting="elevation-unit">
    <span :class="rowLabel">Unit</span>
    <SegmentedControl v-model="state.unit" :items="[{value: 'ft', label: 'Feet'}, {value: 'm', label: 'Meters'}]" label="Unit of the elevation" />
  </div>
</template>
