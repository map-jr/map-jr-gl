<!--
  The demo of /styles (website/build/styles.ts writes the block `::style-demo`, and pages/[...slug].vue shows it over
  the full width of the page): a card for each style, one live map with the settings of the style beside it, places
  that suit the style, and the code that makes the map. The address of the page keeps the style and the settings
  (`?style=elevation&scheme=dark&contours=false`), so a link opens the same map.

  The styles come from the app config (`site.styles`). The frame of the map has `data-map-state` ("loading", "idle" or
  "error"), `data-style`, `data-color-scheme` and `data-global-state` (JSON), which the checks read.
-->
<script setup lang="ts">
import type {MapJrExposed} from '@map-jr/map-jr-gl/vue';
import type {StyleChoice} from '~~/build/styles';
import type {Camera} from '~/utils/home-scenes';
import {codeVariants, firstSettings, globalStateOf, placeGroup, placesOf, settingsOf, styleCode, type CodeVariant, type StylePlace} from '~/utils/style-demo';

const {site} = useAppConfig();
const styles = (site as {styles?: StyleChoice[]}).styles ?? [];
const own = styles.filter(style => style.own), copies = styles.filter(style => !style.own);
const route = useRoute();
const router = useRouter();
const colorMode = useColorMode();

const name = ref(styles[0]?.name ?? '');
const chosen = computed(() => styles.find(style => style.name === name.value) ?? styles[0]!);
const reads = (key: string) => chosen.value.reads.includes(key);
const settings = reactive(firstSettings());
const scheme = ref<'light' | 'dark'>('light');
const terrain = ref(true), globe = ref(false);
const places = computed(() => placesOf(name.value));
const placeId = ref(places.value[0]!.id);
const camera = shallowRef<Camera>(places.value[0]!.camera);

// The server renders the first style in light. The page reads the address once it runs, and the map starts then, so that
// it does not load the first style before the one of the address.
const ready = ref(false);
// The address follows the choices of the reader only. A change of the address while the page starts would race with Nuxt,
// which puts the query of the first request back.
let live = false;
let first: Camera = camera.value;
function chooseStyle(next: string) {
    if (next === name.value) return;
    const before = name.value;
    name.value = next;
    terrain.value = !!chosen.value.terrain;
    globe.value = chosen.value.globe;
    // Styles with streets share their places, so the view stays for a comparison.
    if (placeGroup(before) !== placeGroup(next)) goTo(places.value[0]!, false);
}
onMounted(async () => {
    const {style, scheme: asked} = route.query;
    if (typeof style === 'string' && styles.some(candidate => candidate.name === style)) chooseStyle(style);
    scheme.value = asked === 'dark' || asked === 'light' ? asked : colorMode.value === 'dark' ? 'dark' : 'light';
    Object.assign(settings, settingsOf(route.query));
    placeId.value = places.value[0]!.id;
    first = camera.value = places.value[0]!.camera;
    ready.value = true;
    await nextTick();
    live = true;
});
// A link of the page to another style (the table of the styles) changes the address only.
const root = useTemplateRef<HTMLElement>('root');
watch(() => route.query.style, style => {
    if (!live || typeof style !== 'string' || style === name.value || !styles.some(candidate => candidate.name === style)) return;
    chooseStyle(style);
    root.value?.scrollIntoView();
});

const globalState = computed(() => globalStateOf(chosen.value.reads, settings));
const drawnScheme = computed(() => reads('color-scheme') ? scheme.value : 'light');
// A choice replaces the entry of the history, so that Back leaves the page.
watch([name, scheme, globalState], () => {
    if (!live) return;
    const query: Record<string, string> = {style: name.value};
    if (reads('color-scheme')) query.scheme = scheme.value;
    for (const [key, value] of Object.entries(globalState.value)) query[key] = String(value);
    void router.replace({query, hash: route.hash});
});

const map = useTemplateRef<MapJrExposed>('map');
const state = ref<'loading' | 'idle' | 'error'>('loading');
// An `idle` of the style before can arrive between the choice and the change of the map, so an `idle` counts after
// `styleload` of the new style.
let styleLoaded = false;
watch(() => chosen.value.url, () => { styleLoaded = false; });
watch([() => chosen.value.url, drawnScheme, globalState], () => { state.value = 'loading'; });
const mapProps = computed(() => ({
    ...chosen.value.terrain === undefined ? {} : terrain.value === chosen.value.terrain ? {} : {terrain: terrain.value ? {source: 'terrarium'} : null},
    ...globe.value === chosen.value.globe ? {} : {projection: {type: globe.value ? 'globe' : 'mercator'}},
}));
const controls = [navigationControl({visualizePitch: true}), scaleControl()];

function goTo(place: StylePlace, fly = true) {
    placeId.value = place.id;
    camera.value = place.camera;
    const target = {bearing: 0, pitch: 0, ...place.camera};
    const still = !fly || matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.value?.moveTo(still ? target : {...target, fly: true, preload: true, duration: 4000});
}
// The code follows the map once it stops, and the place is no longer chosen when the reader has left it.
let settle: ReturnType<typeof setTimeout> | undefined;
function onView(view: Required<Camera>) {
    clearTimeout(settle);
    settle = setTimeout(() => {
        camera.value = {center: view.center, zoom: view.zoom, bearing: view.bearing, pitch: view.pitch};
        const place = places.value.find(candidate => candidate.id === placeId.value)?.camera;
        if (place && (Math.abs(place.zoom - view.zoom) > 1 || Math.hypot(place.center[0] - view.center[0], place.center[1] - view.center[1]) > 360 / 2 ** view.zoom)) placeId.value = '';
    }, 300);
}
onBeforeUnmount(() => clearTimeout(settle));

// The choice of the variant is the one of the code blocks of the docs.
const {choice, choose} = useCodeVariant();
const variant = computed<CodeVariant>(() => codeVariants.find(item => item.slug === (choice.value === 'nuxt' ? 'vue' : choice.value))?.slug ?? 'main');
const code = computed(() => styleCode({
    url: chosen.value.url, reads: chosen.value.reads, settings, scheme: scheme.value, camera: camera.value,
    terrain: chosen.value.terrain === undefined ? undefined : terrain.value, styleTerrain: chosen.value.terrain, globe: globe.value, styleGlobe: chosen.value.globe,
}, variant.value));
const {copied, copy} = useCopy();

const row = 'grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2';
const rowLabel = 'label-text text-muted';
</script>

<template>
  <section v-if="chosen" ref="root" class="@container my-6 scroll-mt-20" aria-label="Try the styles" data-style-demo>
    <div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:mx-0 sm:px-0 @3xl:grid @3xl:grid-cols-6 @3xl:overflow-visible" role="group" aria-label="Style">
      <button
        v-for="style in own" :key="style.name" type="button" :aria-pressed="style.name === name" :data-style-button="style.name"
        class="w-36 shrink-0 cursor-pointer border bg-(--site-sheet) p-1 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary @3xl:w-auto"
        :class="style.name === name ? 'border-primary ring-1 ring-primary' : 'border-accented hover:border-inverted'" @click="chooseStyle(style.name)"
      >
        <img :src="`/style-images/${style.name}.webp`" alt="" width="320" height="200" class="aspect-[8/5] w-full object-cover">
        <span class="block truncate px-1 pt-1.5 pb-0.5 text-[0.8125rem] font-medium" :class="style.name === name ? 'text-primary' : 'text-highlighted'">{{ style.title }}</span>
      </button>
    </div>

    <div class="mt-2 grid grid-cols-1 border border-inverted bg-(--site-sheet) @3xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div class="p-1">
        <div class="h-96 border border-accented @3xl:h-full @3xl:min-h-136" :data-map-state="state" :data-style="chosen.name" :data-color-scheme="drawnScheme" :data-global-state="JSON.stringify(globalState)">
          <MapJr
            v-if="ready" ref="map" v-bind="mapProps" :map-style="chosen.url" :initial-view="first" :color-scheme="drawnScheme" :global-state="globalState"
            :controls="controls" :max-pitch="80" cooperative-gestures
            @update:view="onView($event as Required<Camera>)" @styleload="styleLoaded = true" @idle="styleLoaded && (state = 'idle')" @error="state = 'error'"
          />
        </div>
      </div>

      <div class="space-y-4 border-t border-accented p-4 @3xl:border-s @3xl:border-t-0">
        <div>
          <h2 class="font-display text-xl text-highlighted" data-style-title>{{ chosen.title }}</h2>
          <p class="mt-1 text-sm text-pretty text-toned" data-style-text>{{ chosen.text }}</p>
        </div>
        <div class="space-y-2.5" role="group" aria-label="Settings of the style" data-style-settings>
          <StyleSettings v-if="chosen.reads.length" v-model:scheme="scheme" :state="settings" :reads="reads" />
          <p v-else class="text-xs text-muted">This style has one look and no settings.</p>
          <div v-if="chosen.terrain !== undefined" :class="row">
            <span :class="rowLabel">3D terrain</span>
            <USwitch v-model="terrain" size="sm" aria-label="3D terrain" />
          </div>
          <div :class="row">
            <span :class="rowLabel">Globe</span>
            <USwitch v-model="globe" size="sm" aria-label="Globe" />
          </div>
        </div>
        <div class="space-y-2">
          <div :class="rowLabel">Fly to</div>
          <PlaceChips :places="places" :model-value="placeId" size="xs" class="flex-wrap" @pick="goTo" />
        </div>
      </div>
    </div>

    <div v-if="copies.length" class="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Styles of OpenFreeMap">
      <span class="me-1 text-sm text-muted">Styles of OpenFreeMap:</span>
      <UButton
        v-for="style in copies" :key="style.name" :label="style.title.replace(/^OpenFreeMap /, '')" :data-style-button="style.name" :aria-pressed="style.name === name"
        :variant="style.name === name ? 'solid' : 'outline'" color="neutral" size="xs" class="rounded-full" @click="chooseStyle(style.name)"
      />
    </div>

    <div class="mt-4 border border-accented bg-(--site-pre-bg)" data-style-code>
      <div class="flex items-center justify-between gap-3 border-b border-accented bg-(--site-pre-header-bg) py-1 ps-1.5 pe-1">
        <div class="flex min-w-0 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Variant of the code">
          <button
            v-for="item in codeVariants" :key="item.slug" type="button" :aria-pressed="item.slug === variant" :data-code-variant="item.slug"
            class="shrink-0 cursor-pointer px-2.5 py-1 text-[0.8125rem] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            :class="item.slug === variant ? 'font-medium text-primary' : 'text-muted hover:text-highlighted'" @click="choose(item.slug)"
          >{{ item.label }}</button>
        </div>
        <UButton :label="copied ? 'Copied' : 'Copy'" :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'" size="xs" color="neutral" variant="ghost" data-copy-code @click="copy('code', async () => code.join('\n'))" />
      </div>
      <HomeCode :code="code" mark tabindex="0" class="p-4" />
    </div>
    <p class="sr-only" role="status">{{ copied ? 'The code was copied.' : '' }}</p>
  </section>
</template>
