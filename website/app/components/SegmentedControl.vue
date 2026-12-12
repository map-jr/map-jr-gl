<!--
  A segmented control: a rounded track of buttons of which one is pressed, in one row that scrolls sideways when it is
  wider than its place. The panel of the home page (components/home/HomeDemo.vue) and /ssr use it. `size` "sm" is for a
  control that stands on its own, "xs" (the default) for a row of a panel. Each item has a value and a label, and may be disabled.
-->
<script setup lang="ts" generic="T extends string | number | boolean">
withDefaults(defineProps<{items: readonly {value: T; label: string; disabled?: boolean; lang?: string; title?: string; icon?: string}[]; label: string; size?: 'xs' | 'sm'}>(), {size: 'xs'});
const model = defineModel<T>({required: true});
</script>

<template>
  <div role="group" :aria-label="label" class="flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full border border-accented bg-muted p-0.5 [scrollbar-width:none]">
    <UButton
      v-for="item in items" :key="String(item.value)" :size="size" :icon="item.icon" :color="model === item.value ? 'primary' : 'neutral'" :variant="model === item.value ? 'solid' : 'ghost'"
      :disabled="item.disabled" :aria-pressed="model === item.value" :lang="item.lang" :title="item.title" :data-choice="String(item.value)"
      class="shrink-0 rounded-full px-2.5" :class="model === item.value ? '' : 'text-toned hover:bg-accented'" @click="model = item.value"
    >
      <slot name="item" :item="item">{{ item.label }}</slot>
    </UButton>
  </div>
</template>
