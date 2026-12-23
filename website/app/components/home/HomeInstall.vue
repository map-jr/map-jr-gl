<!--
  The install command and the links to the quick start and to the guides of the frameworks. The migration prompt is in the
  section on the compat entry (HomeCompat.vue).
-->
<script setup lang="ts">
const command = 'npm install @map-jr/map-jr-gl';
const {copied, copy} = useCopy();
</script>

<template>
  <div>
    <h2 class="home-title">Install Map Jr. GL</h2>
    <p class="mt-4 flex items-center justify-between gap-3 border border-accented bg-(--site-pre-bg) px-3 py-2 figure-text">
      <span><span class="select-none text-dimmed" aria-hidden="true">$ </span>{{ command }}</span>
      <UButton size="xs" color="neutral" variant="ghost" :icon="copied === 'install' ? 'i-lucide-check' : 'i-lucide-copy'" aria-label="Copy the install command" @click="copy('install', async () => command)" />
    </p>
    <p class="mt-5 home-text">The quick start shows how to add a map to your page. There is also a guide for each framework and for the HTML element.</p>
    <div class="mt-4 flex flex-wrap gap-3">
      <UButton to="/guide/getting-started" trailing-icon="i-lucide-arrow-right">Quick start</UButton>
    </div>
    <p class="mt-4 home-note">
      <NuxtLink class="underline" to="/guide/vue">Vue and Nuxt</NuxtLink>, <NuxtLink class="underline" to="/guide/react">React and Next.js</NuxtLink>, <NuxtLink class="underline" to="/guide/svelte">Svelte</NuxtLink>, <NuxtLink class="underline" to="/guide/html">HTML element</NuxtLink>
    </p>
  </div>
</template>
