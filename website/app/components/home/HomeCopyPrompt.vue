<!--
  The button "Copy prompt" of the home page: it puts the migration prompt (docs/migrate/from-maplibre.md) on the clipboard, for a
  coding agent that moves a project from MapLibre GL JS. The section on the compat entry and the install block show it.
-->
<script setup lang="ts">
const {copied, copy} = useCopy();
</script>

<template>
  <UButton :icon="copied === 'prompt' ? 'i-lucide-check' : 'i-lucide-sparkles'" data-home-copy-prompt @click="copy('prompt', migrationPrompt, migrationPromptUrl)">{{ copied === 'prompt' ? 'Copied' : 'Copy prompt' }}</UButton>
</template>
