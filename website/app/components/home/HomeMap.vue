<!--
  The one live map of the home page (pages/index.vue). The first paint is the SVG of the server renderer from a file of the
  repository, and the map takes over when it has loaded. The visitor can drag the map; the wheel zooms only with Ctrl (⌘ on a
  Mac) and a touch pans only with two fingers (`cooperativeGestures`), so the page scrolls over the map, until the visitor
  uses a control of the panel (`cooperative` false). A click shows what is at the point in a popup, unless it is on a plane
  of the section Flights (a feature of `interactiveLayers`). Each click goes to the panel too (`click`).

  `mapProps` are the props of the map, and a new `camera` moves the camera: a flight, or a cut when the system asks for
  reduced motion. The map draws the color scheme `scheme`, which the panel sets, and
  the stage has the paper of that scheme behind the map, so that nothing shows through around the globe. `data-map-state` is "idle" when the map is drawn and ready, "error" when it cannot be shown (the SVG
  stays), and the checks read it. `renderer` is the thread that draws, once the map has loaded, and again when it changes.
-->
<script setup lang="ts">
import type {MapJrExposed} from '@map-jr/map-jr-gl/vue';
import {styleChoices, styleUrl, type Camera, type HomeClick, type HomeView, type StyleId} from '~/utils/home-scenes';
// The first paint: a render of the first scene by the server renderer, written by scripts/first-paint.mjs. It is a file of
// the repository, so the build needs no network (#1391). It is 2560 by 1600 CSS pixels at 1:1, centered on the stage, with both
// color schemes (the dark one under the class `dark` on <html>) and the controls at the corners of the stage (#3704).
import firstPaint from '~/assets/home-first-paint.html?raw';

const props = defineProps<{mapProps: Record<string, unknown>; camera: Camera; scheme: 'light' | 'dark'; cooperative: boolean; popups: boolean}>();
const emit = defineEmits<{state: [string]; renderer: [string]; view: [HomeView]; style: [StyleId]; click: [HomeClick]; followend: []}>();

const view = useHomeView();
const state = ref<'loading' | 'idle' | 'error'>('loading');
const map = useTemplateRef<MapJrExposed>('map');
// The control of the styles lists the styles of the panel (HomeDemo.vue). A choice sets the style of the map, and the
// panel takes it over (`style`), so that the menu of the panel and the code agree. An entry has one form, without
// `colorSchemes`, so a choice keeps the color scheme of the panel.
const controls = [
    stylesControl({
        // At the top left, where the first paint has no control: the first paint has no button of the styles (#4332), so
        // at the top right the navigation would move down when the map takes over.
        position: 'top-left',
        entries: styleChoices.map(choice => ({label: choice.label, style: styleUrl(choice.id)})),
        onStyleChange: entry => {
            const choice = styleChoices.find(candidate => candidate.label === entry.label);
            if (choice) emit('style', choice.id);
        },
    }),
    navigationControl(),
    scaleControl(),
];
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
    // A flight of 5 s: with `fly: {maxDuration}`, a long flight would jump. With `preload: true` the camera waits up to 2 s
    // at the start for the coarse tiles of the path, so that the frames of the flight have tiles to draw.
    map.value.moveTo(reduced ? target : {...target, fly: true, preload: true, duration: 5000});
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
// A click asks the map for the features that it draws at the point and the elevation of the ground there, and shows the
// answer in a popup at the point. The last answer stays until the new one is there, so that the popup does not flash.
type Answer = {lngLat: [number, number]; elevation: number | null; features: {name: string; layer: string; type: string}[]; asking?: boolean};
// An icon for each type of layer in the list of features.
const layerIcons: Record<string, string> = {symbol: 'i-lucide-type', line: 'i-lucide-route', fill: 'i-lucide-square', 'fill-extrusion': 'i-lucide-building-2', circle: 'i-lucide-circle-dot', raster: 'i-lucide-image', hillshade: 'i-lucide-mountain', 'color-relief': 'i-lucide-mountain', background: 'i-lucide-layers'};
const answer = shallowRef<Answer | null>(null);
let asked = 0;
async function onClick(event: HomeClick) {
    emit('click', {point: event.point, lngLat: event.lngLat, features: event.features ?? []});
    if (!props.popups || event.features?.length) return;
    const instance = ready ? map.value as unknown as {queryFeatures: (at: {x: number; y: number}) => Promise<{properties: Record<string, unknown>; layer: {id: string; type: string}}[]>; queryElevation: (at: [number, number]) => Promise<number | null>} | null : null;
    if (!instance) return;
    const mine = ++asked;
    // The first click shows that the map is asked. A later click keeps the old answer until the new one is there.
    if (!answer.value) answer.value = {lngLat: event.lngLat, elevation: null, features: [], asking: true};
    try {
        // A style without a raster-dem source has no elevation: queryElevation rejects (E11214), and the popup shows the
        // features alone.
        const [features, elevation] = await Promise.all([instance.queryFeatures(event.point), instance.queryElevation(event.lngLat).catch(() => null)]);
        // A newer click has asked again, or the popup was closed.
        if (mine !== asked) return;
        const seen = new Set<string>();
        answer.value = {lngLat: event.lngLat, elevation, features: features.filter(feature => !seen.has(feature.layer.id) && seen.add(feature.layer.id)).slice(0, 4)
            .map(feature => ({name: String(feature.properties['name:en'] ?? feature.properties.name ?? feature.properties.class ?? ''), layer: feature.layer.id, type: feature.layer.type}))};
    } catch {
        if (mine === asked) answer.value = null;
    }
}
// The title of the popup: the first name among the features, or the kind of the first feature.
const title = (found: Answer) => found.features.find(feature => feature.name)?.name || found.features[0]?.type || 'A place with no features';
// The popup is mostly opaque, white or the ink of the site, so its text reads well over any style
// (docs/reference/css.md: the default is translucent white at .65).
const popupBackground = computed(() => props.scheme === 'dark' ? 'rgb(29 29 31 / 0.85)' : 'rgb(255 255 255 / 0.85)');
const closeAnswer = () => { asked++; answer.value = null; };
watch(() => props.popups, on => { if (!on) closeAnswer(); });
const degrees = (value: number) => value.toLocaleString('en', {maximumFractionDigits: 4});

// The map, for the panel: `null` until the map has loaded.
defineExpose({instance: () => ready ? map.value : null});
</script>

<template>
  <div ref="root" class="absolute inset-0" :style="{backgroundColor: scheme === 'dark' ? '#17181a' : '#f6f5f2', '--map-popup-background': popupBackground}" data-home-map :data-map-state="state" :data-camera="how">
    <p v-if="unsupported" class="absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] border border-accented bg-default/90 px-3 py-1 text-center text-sm text-muted">This browser has no WebGL2, so the map is a still picture.</p>
    <MapJr
      v-if="!unsupported"
      ref="map"
      v-bind="mapProps"
      :initial-view="first"
      :cooperative-gestures="cooperative"
      :color-scheme="scheme"
      :controls="controls"
      @update:view="onView"
      @click="onClick"
      @load="onLoad"
      @followend="emit('followend')"
      @idle="onIdle"
      @error="state = 'error'"
    >
      <MapOverlay v-if="answer" :lng-lat="answer.lngLat" popup data-home-answer @close="closeAnswer">
        <div class="w-52 text-xs" role="status">
          <p class="label-text opacity-60">What is here</p>
          <p class="mt-1 truncate pe-4 font-display text-base leading-tight font-semibold first-letter:uppercase">{{ answer.asking ? 'Asking the map…' : title(answer) }}</p>
          <div class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span v-if="!answer.asking && answer.elevation !== null" class="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 font-medium text-primary">
              <UIcon name="i-lucide-mountain" class="size-3.5" />
              {{ Math.round(answer.elevation).toLocaleString('en') }} m
            </span>
            <span class="figure-text opacity-60">{{ degrees(answer.lngLat[1]) }}, {{ degrees(answer.lngLat[0]) }}</span>
          </div>
          <ul v-if="!answer.asking" class="mt-2.5 space-y-1.5 border-t border-current/15 pt-2">
            <li v-for="feature in answer.features" :key="feature.layer" class="flex items-start gap-2">
              <UIcon :name="layerIcons[feature.type] ?? 'i-lucide-shapes'" class="mt-px size-3.5 shrink-0 text-primary" />
              <span class="min-w-0 flex-1">
                <span class="block truncate first-letter:uppercase">{{ feature.name || feature.type }}</span>
                <span class="block truncate figure-text text-[10px] opacity-60">{{ feature.layer }}</span>
              </span>
            </li>
            <li v-if="!answer.features.length" class="opacity-60">No style layer draws a feature here.</li>
          </ul>
          <p class="mt-2 figure-text text-[10px] whitespace-nowrap opacity-50">{{ answer.elevation === null ? 'queryFeatures' : `queryFeatures · queryElevation: ${Math.round(answer.elevation).toLocaleString('en')} m` }}</p>
        </div>
      </MapOverlay>
    </MapJr>
    <!-- The sign of loading: quiet, on the first paint, and gone in the frame in which the first paint goes (#4120). -->
    <p v-if="state === 'loading'" class="home-loading" role="status" data-home-loading><UIcon name="i-lucide-loader-circle" class="size-3.5 motion-safe:animate-spin" aria-hidden="true" />Loading the map…</p>
    <!-- eslint-disable-next-line vue/no-v-html -- a file of the repository, not input -->
    <div v-if="showFirst" class="absolute inset-0 z-10 overflow-hidden" data-home-first v-html="firstPaint" />
  </div>
</template>

<style>
.home-loading { position: absolute; z-index: 20; inset-block-start: 0.75rem; inset-inline-start: 0.75rem; display: flex; width: fit-content; align-items: center; gap: 0.375rem; padding: 0.25rem 0.75rem; font-size: 0.8125rem; color: var(--ui-text-toned); border: 1px solid var(--ui-border-accented); border-radius: 9999px; background: color-mix(in oklab, var(--ui-bg) 90%, transparent); pointer-events: none; }
</style>
