<!--
  A row of places as pills, each with an icon and the kind of place ("City center", "Mountains"); the name of the place is
  its title. The pill of `modelValue` is pressed. A click emits `pick` with the place. The default slot comes after the
  pills (/ssr shows "Your view" there). The event `preview` comes with the place when the mouse or a pen
  enters a pill and when a pill gets focus from the keyboard (touch has no hover), so that a page can load what a click
  will need. Used by pages/ssr.vue and components/home/HomeDemo.vue.
-->
<script setup lang="ts" generic="T extends {id: string; label: string; kind: string; icon: string; zoom?: number}">
defineProps<{places: readonly T[]; modelValue?: string; size?: 'sm' | 'xs'}>();
const emit = defineEmits<{pick: [T]; preview: [T]}>();
const enter = (event: PointerEvent, place: T) => event.pointerType !== 'touch' && emit('preview', place);
const focus = (event: FocusEvent, place: T) => (event.target as HTMLElement).matches(':focus-visible') && emit('preview', place);
</script>

<template>
  <div class="flex gap-1.5" role="group" aria-label="Places">
    <button
      v-for="place in places" :key="place.id" type="button" :title="place.zoom === undefined ? place.label : `${place.label}, zoom ${place.zoom}`"
      class="flex shrink-0 items-center gap-1.5 rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
      :class="[size === 'xs' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm', modelValue === place.id ? 'border-primary bg-primary/10 text-highlighted' : 'border-muted text-toned hover:border-accented']"
      :aria-pressed="modelValue === place.id" :data-place="place.id" @click="$emit('pick', place)" @pointerenter="enter($event, place)" @focus="focus($event, place)"
    >
      <UIcon :name="place.icon" :class="size === 'xs' ? 'size-3.5' : 'size-4'" class="shrink-0" />
      {{ place.kind }}
    </button>
    <slot />
  </div>
</template>
