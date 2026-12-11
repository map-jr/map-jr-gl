<!--
  The one live map of the home page (pages/index.vue). The first paint is the SVG of the server renderer from a file of the
  repository, and the map takes over when it has loaded. The visitor can drag the map; the wheel zooms only with Ctrl (⌘ on a
  Mac) and a touch pans only with two fingers (`cooperativeGestures`), so the page scrolls over the map.

  `mapProps` are the props of the map, and a new `camera` moves the camera: a flight, or a cut when the system asks for
  reduced motion. The map draws the color scheme `scheme`, which the panel sets, and
  the stage has the paper of that scheme behind the map, so that nothing shows through around the globe. `data-map-state` is "idle" when the map is drawn and ready, "error" when it cannot be shown (the SVG
  stays), and the checks read it. `renderer` is the thread that draws, once the map has loaded, and again when it changes.
-->
<script setup lang="ts">
import type {MapJrExposed} from '@map-jr/map-jr-gl/vue';
import type {Camera, HomeClick, HomeView} from '~/utils/home-scenes';
// The first paint: a render of the first scene by the server renderer, written by scripts/first-paint.mjs. It is a file of
// the repository, so the build needs no network (#1391). It is 2560 by 1600 CSS pixels at 1:1, centered on the stage, with both
// color schemes (the dark one under the class `dark` on <html>) and the controls at the corners of the stage (#3704).
import firstPaint from '~/assets/home-first-paint.html?raw';

const props = defineProps<{mapProps: Record<string, unknown>; camera: Camera; scheme: 'light' | 'dark'}>();
const emit = defineEmits<{state: [string]; renderer: [string]; view: [HomeView]; click: [HomeClick]}>();

const view = useHomeView();
const state = ref<'loading' | 'idle' | 'error'>('loading');
const map = useTemplateRef<MapJrExposed>('map');
const controls = [navigationControl(), scaleControl()];
// The camera of the first scene is the first view of the map, and a later scene moves the camera.
const first = props.camera;
let ready = false;
// How the last move went, "fly" or "cut" (the checks read it).
const how = ref('');

watch(state, value => emit('state', value));

function move(camera: Camera) {
    if (!ready || !map.value) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = {center: camera.center, zoom: camera.zoom, bearing: camera.bearing ?? 0, pitch: camera.pitch ?? 0};
    // A cut for a reader who prefers reduced motion. (The library also jumps then.)
    how.value = reduced ? 'cut' : 'fly';
    // A flight of a fixed duration: with `fly: {maxDuration}`, a long flight would jump.
    map.value.moveTo(reduced ? target : {...target, fly: true, duration: 4000});
}
watch(() => props.camera, move);

// The checks read the map through the element (`__homeMap`) to compare its places with those of the first paint.
const root = useTemplateRef<HTMLElement & {__homeMap?: unknown}>('root');
let stopRenderer: (() => void) | undefined;
onBeforeUnmount(() => stopRenderer?.());
function onLoad() {
    ready = true;
    if (root.value) root.value.__homeMap = map.value;
    // The map is at its first view already. A flight here would show a half-drawn map under the first paint.
    // (The renderer can change after `load`, when the map moves to the main thread; #1840.)
    stopRenderer?.();
    stopRenderer = map.value?.state.subscribe(s => s.renderer, r => emit('renderer', r ?? ''));
    emit('renderer', map.value?.state.get().renderer ?? '');
    const now = props.camera;
    if (now.center[0] === first.center[0] && now.center[1] === first.center[1] && now.zoom === first.zoom && (now.bearing ?? 0) === (first.bearing ?? 0) && (now.pitch ?? 0) === (first.pitch ?? 0)) return;
    move(now);
}

function onIdle() {
    state.value = 'idle';
    // The first paint covers the map and its controls until the map has drawn its first view. It goes in the same frame
    // as the idle state, so the map and the controls show together (#1416).
    showFirst.value = false;
}

// Without WebGL 2 the map cannot start, and the library would show a message. The first paint is outside of the map and stays,
// and the live map is not made.
const showFirst = ref(true);
const unsupported = ref(false);
function hasWebGL2() {
    try {
        const gl = document.createElement('canvas').getContext('webgl2');
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
        return !!gl;
    } catch { return false; }
}
onMounted(() => {
    if (hasWebGL2()) return;
    unsupported.value = true;
    state.value = 'error';
});
const onView = (next: HomeView) => {
    view.value = {center: next.center, zoom: next.zoom};
    emit('view', {center: next.center, zoom: next.zoom, bearing: next.bearing, pitch: next.pitch});
};
const onClick = (event: HomeClick) => emit('click', {point: event.point, lngLat: event.lngLat});

// The map, for the panel of demos: `null` until the map has loaded.
defineExpose({instance: () => ready ? map.value : null});
</script>

<template>
  <div ref="root" class="absolute inset-0" :style="{backgroundColor: scheme === 'dark' ? '#17181a' : '#f6f5f2'}" data-home-map :data-map-state="state" :data-camera="how">
    <p v-if="unsupported" class="absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] border border-accented bg-default/90 px-3 py-1 text-center text-sm text-muted">This browser has no WebGL2, so the map is a still picture.</p>
    <MapJr
      v-if="!unsupported"
      ref="map"
      v-bind="mapProps"
      :initial-view="first"
      cooperative-gestures
      :color-scheme="scheme"
      :controls="controls"
      @update:view="onView"
      @click="onClick"
      @load="onLoad"
      @idle="onIdle"
      @error="state = 'error'"
    />
    <!-- The sign of loading: quiet, on the first paint, and gone in the frame in which the first paint goes (#4120). -->
    <p v-if="state === 'loading'" class="home-loading" role="status" data-home-loading><UIcon name="i-lucide-loader-circle" class="size-3.5 motion-safe:animate-spin" aria-hidden="true" />Loading the map…</p>
    <!-- eslint-disable-next-line vue/no-v-html -- a file of the repository, not input -->
    <div v-if="showFirst" class="absolute inset-0 z-10 overflow-hidden" data-home-first v-html="firstPaint" />
  </div>
</template>

<style>
.home-loading { position: absolute; z-index: 20; inset-block-start: 0.75rem; inset-inline-start: 0.75rem; display: flex; width: fit-content; align-items: center; gap: 0.375rem; padding: 0.25rem 0.75rem; font-size: 0.8125rem; color: var(--ui-text-toned); border: 1px solid var(--ui-border-accented); border-radius: 9999px; background: color-mix(in oklab, var(--ui-bg) 90%, transparent); pointer-events: none; }
</style>
