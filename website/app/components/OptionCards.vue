<!--
  A row of option cards, of which one is chosen (a radio group): each card has a label, a figure under it (such as a
  size) and a note in smaller type, and the suggested card has a badge. /ssr uses it for the detail, the tile zoom,
  the precision, the terrain and the images of the first view.
-->
<script setup lang="ts" generic="T extends string | number | boolean">
defineProps<{items: readonly {value: T; label: string; figure?: string; note?: string; suggested?: boolean}[]; label: string}>();
const model = defineModel<T>({required: true});
</script>

<template>
  <div class="grid gap-1.5" :class="items.length === 2 ? 'grid-cols-2' : 'grid-cols-4'" role="radiogroup" :aria-label="label">
    <button
      v-for="item in items" :key="String(item.value)" type="button" role="radio" :aria-checked="model === item.value"
      class="relative rounded-md border px-1 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      :class="model === item.value ? 'border-primary bg-primary/10' : 'border-muted hover:border-accented hover:bg-elevated/50'"
      @click="model = item.value"
    >
      <span class="block text-sm font-medium text-highlighted">{{ item.label }}</span>
      <span class="figure-text block text-xs text-muted">{{ item.figure ?? '…' }}</span>
      <span v-if="item.note !== undefined" class="figure-text block text-[11px] text-dimmed">{{ item.note }}</span>
      <UBadge v-if="item.suggested" size="sm" class="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full px-1.5 py-0 text-[10px] whitespace-nowrap">Suggested</UBadge>
    </button>
  </div>
</template>
