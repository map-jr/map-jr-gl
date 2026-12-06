<script setup>
// A label in "Noto Sans Bold" (#3396), a font of mapJr.image.fonts in nuxt.config, whose file @nuxt/fonts finds in public/fonts
// (test/nuxt.mjs copies it there). test/nuxt.mjs renders the same image, with the same style, without the font and compares the two.
const style = {version: 8, sources: {label: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
  layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
    {id: 'label', type: 'symbol', source: 'label', layout: {'text-field': 'Hamburgefonstiv', 'text-font': ['Noto Sans Bold'], 'text-size': 32}, paint: {'text-color': '#000'}}]};
</script>

<template>
  <MapJrImage :map-style="style" :initial-view="{center: [0, 0], zoom: 2}" :width="400" :height="120" format="png" :pixel-ratios="[1]" :attribution="false" alt="A label in Noto Sans Bold" />
</template>
