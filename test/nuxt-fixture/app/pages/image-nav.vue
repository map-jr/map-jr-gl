<script setup>
// A page without a <MapJrImage> that links to /image-client: the navigation renders that page in the browser, so no server
// render has registered the options of its image, and the component draws a map in place of the image (#3445).
</script>

<template>
  <NuxtLink id="to-client" to="/image-client">Image</NuxtLink>
</template>
