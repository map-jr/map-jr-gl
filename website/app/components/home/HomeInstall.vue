<!--
  Stop 7: the install command, the migration prompt with a copy button (HomeCopyPrompt.vue), and the migration guides.
-->
<script setup lang="ts">
const command = 'pnpm add @map-jr/map-jr-gl';
const {copied, copy} = useCopy();
</script>

<template>
  <div>
    <h2 class="home-title">Install it</h2>
    <p class="mt-4 flex items-center justify-between gap-3 border border-accented bg-(--site-pre-bg) px-3 py-2 figure-text">
      <span><span class="select-none text-dimmed" aria-hidden="true">$ </span>{{ command }}</span>
      <UButton size="xs" color="neutral" variant="ghost" :icon="copied === 'install' ? 'i-lucide-check' : 'i-lucide-copy'" aria-label="Copy the install command" @click="copy('install', async () => command)" />
    </p>
    <p class="mt-5 home-text">To move a project from MapLibre GL JS, give a coding agent the migration prompt.</p>
    <div class="mt-4 flex flex-wrap gap-3">
      <HomeCopyPrompt />
      <UButton to="/migrate/from-maplibre" color="neutral" variant="outline">Migration guide</UButton>
    </div>
    <p class="mt-4 home-note">
      More guides: <NuxtLink class="underline" to="/migrate/wrappers">wrappers such as react-map-gl</NuxtLink> and <NuxtLink class="underline" to="/migrate/compat-to-main-api">from the compat entry to the main API</NuxtLink>.
    </p>
  </div>
</template>
