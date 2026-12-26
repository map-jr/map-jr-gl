<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].

const steps = [
  {text: 'The Rhine begins at Lake Toma, a small lake in the Swiss Alps.', view: {center: [8.6724, 46.6325], zoom: 13}},
  {text: 'Near Schaffhausen, the river falls 23 meters at the Rhine Falls.', view: {center: [8.6155, 47.6779], zoom: 14}},
  {text: 'At the Loreley, the river makes a sharp turn in a narrow valley.', view: {center: [7.729, 50.1394], zoom: 13}},
  {text: 'The river reaches the North Sea at Hook of Holland.', view: {center: [4.11, 51.98], zoom: 11}},
];

const map = useTemplateRef('map');
const paragraphs = useTemplateRef('paragraphs');

// Calls back when a paragraph crosses a line in the lower half of the window.
function watchSteps() {
  const observer = new IntersectionObserver(entries => {
    const step = entries.find(entry => entry.isIntersecting);
    if (step) map.value?.moveTo({...steps[step.target.dataset.step].view, fly: true, duration: 2000});
  }, {root: document, rootMargin: '-75% 0px -25%'});
  for (const paragraph of paragraphs.value) observer.observe(paragraph);
}
</script>

<template>
  <div style="position: sticky; top: 0; z-index: 1; height: 50vh">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="steps[0].view"
      :interactive="false"
      :attribution="{compact: true}"
      @load="watchSteps"
    />
  </div>
  <p v-for="(step, i) in steps" :key="i" ref="paragraphs" :data-step="i" style="min-height: 50vh">{{ step.text }}</p>
</template>
