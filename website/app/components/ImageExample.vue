<!--
  The box of an example page whose only form is a Nuxt page with <MapJrImage> (LiveExample.vue). The box renders the example file itself
  (examples/<id>.nuxt.vue) as a component, so that a change of the example changes the box. The module for Nuxt renders the
  image when `nuxt generate` prerenders the page, and writes it as a file under /_map-jr/ (#4098).
-->
<script setup lang="ts">
const props = defineProps<{id: string}>();
// Only the image examples: another Nuxt example may need a Nuxt application or a Map Jr map in the page.
const pages = import.meta.glob('../../../examples/static-image.nuxt.vue', {eager: true, import: 'default'}) as Record<string, Component>;
const page = computed(() => pages[`../../../examples/${props.id}.nuxt.vue`]);
</script>

<template>
  <div class="flex h-130 items-center justify-center overflow-auto bg-(--site-sheet) p-3">
    <component :is="page" v-if="page" />
  </div>
</template>
