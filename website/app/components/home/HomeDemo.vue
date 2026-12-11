<!--
  The panel beside the map of the home page. It has seven demos (utils/home-scenes.ts), and each choice changes the map
  (`update:mapProps`, `update:camera`, `update:scheme`). Below the choices is the description of `@map-jr/map-jr-gl` that
  makes the same map; a line that a choice changed is marked for a moment.

  `map` gives the map once it has loaded, `view` is its view, `click` is the last click on it, and `renderer` is the thread
  that draws it (components/home/HomeMap.vue). `mapState` is the state of the map: until it is "idle" the controls are
  disabled (they stay in their places, so that the layout does not move when the map has loaded), and a line says why.

  - "styles": the color scheme of the map starts as the color mode of the site and follows a change of that mode. A
    choice of the panel changes the map only.
  - "markers": a click on the map adds a marker.
  - "camera": a slider sets one value of the view, and a place is a flight.
  - "worker": the panel names the thread that draws the map, and its button turns the map and then blocks the thread of the
    page for two seconds.
  - "query": a click asks the map for the features and the elevation at the point.
  - Above the demos, "Server render" shows the SVG of the server renderer for the scene in place of the live map, and a
    checkbox applies the settings of the style for the server render (`update:tuned`). Choices that the server renderer
    draws in another way are disabled while it shows.
-->
<script setup lang="ts">
import {countChoices, projectionChoices, roofChoices, demoCamera, demoCode, demoProps, exaggerationChoices, firstState, languageChoices, type StageView, paletteChoices, placeChoices, shapeChoices, styleChoices, type Camera, type DemoId, type HomeClick, type HomeView} from '~/utils/home-scenes';

type Feature = {properties: Record<string, unknown>; layer: {id: string; type: string}; sourceLayer?: string};
type MapLike = {
    moveTo: (to: Record<string, unknown>) => void;
    queryFeatures: (at: {x: number; y: number}) => Promise<Feature[]>;
    queryElevation: (at: [number, number]) => Promise<number | null>;
    toBlob: (type?: string) => Promise<Blob>;
};
const props = defineProps<{map: () => MapLike | null; view?: HomeView; click?: HomeClick; renderer: string; mapState: string}>();
const emit = defineEmits<{'update:mapProps': [Record<string, unknown>]; 'update:camera': [Camera]; 'update:scheme': ['light' | 'dark']; 'update:stageView': [StageView]; 'update:tuned': [boolean]}>();

// The view of the stage: the live map, or the SVG of the server renderer for the same scene (components/home/HomeServerRender.vue).
// `tuned` applies the settings of the style for the server render.
const stageView = ref<StageView>('live');
const tuned = ref(false);
watch(stageView, next => emit('update:stageView', next));
watch(tuned, next => emit('update:tuned', next));
const server = computed(() => stageView.value === 'server');
const stageViews: {id: StageView; label: string; icon: string}[] = [
    {id: 'live', label: 'Live map', icon: 'i-lucide-map'},
    {id: 'server', label: 'Server render', icon: 'i-lucide-server'},
];
const pill = (on: boolean) => on ? 'border-primary bg-primary/10 text-highlighted' : 'border-muted text-toned hover:border-accented';

const demos: {id: DemoId; label: string; icon: string; text: string; link: string; linkLabel: string}[] = [
    {id: 'styles', label: 'Styles', icon: 'i-lucide-palette', link: '/styles', linkLabel: 'The styles',
        text: 'One style has the light and the dark colors and the names in each language of the tiles. A choice sets one value of the description, and the map loads no new style.'},
    {id: 'markers', label: 'Markers', icon: 'i-lucide-map-pin', link: '/guide/markers-and-popups', linkLabel: 'Guide: markers and popups',
        text: 'One symbol layer draws every marker from an SVG template, and each point fills the slot {{color}} of the template from its data. Click the map to add a marker of your own.'},
    {id: 'terrain', label: 'Terrain', icon: 'i-lucide-mountain', link: '/guide/terrain', linkLabel: 'Guide: terrain and elevation',
        text: '3D terrain, hillshade and contour lines come from one elevation source. The library makes the contour lines in the browser.'},
    {id: 'buildings', label: 'Buildings', icon: 'i-lucide-building-2', link: '/reference/description#geometryseed', linkLabel: 'Reference: geometrySeed',
        text: 'Each building takes its color from its seed (geometrySeed). fill-extrusion-rounded-corner-distance rounds the corners of a flat roof, and fill-extrusion-roof-shape shapes the roofs.'},
    {id: 'camera', label: 'Camera', icon: 'i-lucide-video', link: '/guide/view-and-camera', linkLabel: 'Guide: the view and the camera',
        text: 'The view of the map is state that your code reads and sets. A slider sets one value of the view, and a place is a flight.'},
    {id: 'worker', label: 'Worker', icon: 'i-lucide-cpu', link: '/reference/description#renderer', linkLabel: 'Reference: renderer',
        text: 'Where the browser allows it, the map draws in a worker, so it keeps moving while the page is busy.'},
    {id: 'query', label: 'Query', icon: 'i-lucide-mouse-pointer-click', link: '/recipes/query', linkLabel: 'Recipe: query what is at a position',
        text: 'Click the map. The map answers with the features that it draws at the point and the elevation of the ground there, each as a promise.'},
];
const demo = ref<DemoId>('styles');
// A server render is a still picture: the demos that need the live map (a thread that draws, a click that asks) have none.
const serverApplies = computed(() => demo.value !== 'worker' && demo.value !== 'query');
watch(serverApplies, applies => { if (!applies) stageView.value = 'live'; });
const current = computed(() => demos.find(item => item.id === demo.value)!);
const currentStyle = computed(() => styleChoices.find(item => item.id === state.style)!);
const state = reactive(firstState());

// The color scheme of the map. The server does not know the color mode of the visitor, so the page shows "light" until
// it runs in the browser.
const colorMode = useColorMode();
const scheme = ref<'light' | 'dark'>('light');
let armed = false;
onMounted(() => {
    scheme.value = colorMode.value === 'dark' ? 'dark' : 'light';
    nextTick(() => { armed = true; });
});
watch(() => colorMode.value, mode => { scheme.value = mode === 'dark' ? 'dark' : 'light'; });
watch(scheme, next => emit('update:scheme', next), {flush: 'sync'});

watch(() => demoProps(demo.value, state), next => emit('update:mapProps', next));
watch(() => demoCamera(demo.value, state), next => emit('update:camera', next));

// The lines of the description. The first lines of the page are not marked.
const lines = computed(() => demoCode(demo.value, state, scheme.value));
const marking = ref(false);
watch(lines, () => { if (armed) marking.value = true; }, {flush: 'sync'});

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// A click on the map: a marker in "markers", a query in "query".
let asked = 0;
const answer = ref<{lngLat: [number, number]; elevation: number | null; features: {name: string; layer: string; type: string}[]} | 'asking' | null>(null);
watch(() => props.click, async click => {
    const map = props.map();
    if (!click || !map) return;
    if (demo.value === 'markers') state.added = [...state.added, click.lngLat].slice(-200);
    if (demo.value !== 'query') return;
    state.picked = click.lngLat;
    const mine = ++asked;
    // The last answer stays until the new one is there, so that the box does not flash.
    if (!answer.value) answer.value = 'asking';
    try {
        const [features, elevation] = await Promise.all([map.queryFeatures(click.point), map.queryElevation(click.lngLat)]);
        // A newer click has asked again.
        if (mine !== asked) return;
        const seen = new Set<string>();
        answer.value = {lngLat: click.lngLat, elevation, features: features.filter(feature => feature.layer.id !== 'picked' && !seen.has(feature.layer.id) && seen.add(feature.layer.id)).slice(0, 4)
            .map(feature => ({name: String(feature.properties['name:en'] ?? feature.properties.name ?? feature.properties.class ?? ''), layer: feature.layer.id, type: feature.layer.type}))};
    } catch {
        if (mine === asked) answer.value = null;
    }
});

// The demo "camera".
const set = (field: 'zoom' | 'pitch' | 'bearing', event: Event) => props.map()?.moveTo({[field]: Number((event.target as HTMLInputElement).value)});
// A flight of 5 seconds. (`fly: {maxDuration}` would jump to a place that is farther than that.) With `preload: true` the
// camera waits up to 2 s at the start for the coarse tiles of the path, so that the frames of the flight have tiles to draw.
// The library jumps when the system asks for reduced motion.
const flyTo = (camera: Camera) => props.map()?.moveTo({center: camera.center, zoom: camera.zoom, pitch: camera.pitch ?? 0, bearing: camera.bearing ?? 0, fly: {preload: true}, duration: 5000});
const sliders = [
    {field: 'zoom', label: 'Zoom', min: 1, max: 18, step: 0.1, unit: ''},
    {field: 'pitch', label: 'Pitch', min: 0, max: 85, step: 1, unit: '°'},
    {field: 'bearing', label: 'Bearing', min: -180, max: 180, step: 1, unit: '°'},
] as const;
// A turn of the globe or of the map, in a time. It returns false when the map cannot animate.
function animate(to: Record<string, unknown>, duration: number) {
    const map = props.map();
    if (!map || reducedMotion()) return false;
    map.moveTo({...to, duration});
    return true;
}
const spin = () => props.view && animate({center: [props.view.center[0] + 170, props.view.center[1]]}, 7000);

// The picture of the map as a PNG file.
const saving = ref(false);
async function save() {
    const map = props.map();
    if (!map || saving.value) return;
    saving.value = true;
    try {
        const url = URL.createObjectURL(await map.toBlob('image/png'));
        const link = Object.assign(document.createElement('a'), {href: url, download: 'map-jr-gl.png'});
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    } finally {
        saving.value = false;
    }
}

// The thread of the demo "camera": the button turns the map and then blocks the thread of the page.
// The bar of the demo "worker" moves one step in each frame of the page, so it stands still while the page is blocked.
const blocked = ref<'' | 'turning' | 'done' | 'still'>('');
const frames = ref(0);
let frame = 0;
const tick = () => { frames.value++; frame = requestAnimationFrame(tick); };
watch(demo, now => {
    cancelAnimationFrame(frame);
    if (now === 'worker') frame = requestAnimationFrame(tick);
    blocked.value = '';
    answer.value = null;
}, {flush: 'post'});
onBeforeUnmount(() => cancelAnimationFrame(frame));
const blockMs = 2000;
function block() {
    if (blocked.value === 'turning') return;
    const turns = animate({bearing: (props.view?.bearing ?? 0) + 150}, 4500);
    blocked.value = 'turning';
    // The map starts to turn first. Then this loop keeps the thread of the page busy.
    setTimeout(() => {
        const end = performance.now() + blockMs;
        while (performance.now() < end);
        blocked.value = turns ? 'done' : 'still';
    }, 500);
}
const rendererText = computed(() => props.renderer === 'worker' ? 'This map draws in a worker.' : props.renderer === 'main' ? 'In this browser the map draws on the thread of the page, so the map stops with the page.' : 'The map has not loaded yet.');
const waiting = computed(() => props.mapState !== 'idle');
const waitingText = computed(() => props.mapState === 'error' ? 'The map could not load, so these do nothing.' : 'The map is loading, so these wait for it.');
const degrees = (value: number) => value.toLocaleString('en', {maximumFractionDigits: 4});
</script>

<template>
  <section class="home-demo" aria-labelledby="home-demo-title" data-home-demo :data-demo="demo">
    <h2 id="home-demo-title" class="label-text font-medium text-muted">Try it on the map</h2>
    <!-- One line in a fixed place says why the controls are disabled, and it keeps its height when the map has loaded. -->
    <p class="mt-1 min-h-5 text-sm text-muted" role="status" data-home-waiting>{{ waiting ? waitingText : '' }}</p>
    <fieldset class="home-fields" :disabled="waiting" data-home-fields>
    <!-- The views of the stage, as a segmented control, and beside it the option "First view" of the server render. -->
    <div class="mt-1 flex items-center gap-3" data-home-stage>
      <div class="home-choices" role="group" aria-label="What the stage shows">
        <button
          v-for="item in stageViews" :key="item.id" type="button" class="home-choice" :aria-pressed="stageView === item.id" :data-choice="`stage-${item.id}`"
          :disabled="item.id === 'server' && !serverApplies" :title="item.id === 'server' && !serverApplies ? 'A server render is a still picture, so this demo has none.' : undefined" @click="stageView = item.id"
        >
          <UIcon :name="item.icon" class="hidden size-4 shrink-0 sm:block" />
          {{ item.label }}
        </button>
      </div>
      <span class="flex shrink-0 items-center gap-0.5">
        <label class="flex items-center gap-1.5 text-sm" :class="server ? 'text-toned' : 'text-dimmed'" data-home-tuned>
          <input v-model="tuned" type="checkbox" :disabled="!server" class="size-4 accent-(--ui-primary)" data-choice="stage-tuned">
          First view
        </label>
        <UPopover :content="{side: 'bottom', align: 'end'}">
          <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-info" aria-label="What the option First view does" data-home-tuned-info />
          <template #content>
            <div class="max-w-72 space-y-2 p-3 text-sm">
              <p>A page can show a server render as the first view of a map, until the map replaces it. This option applies the settings that the style has for that render, which keep the SVG small.</p>
              <NuxtLink to="/ssr" class="text-primary hover:underline">Tune the first view</NuxtLink>
            </div>
          </template>
        </UPopover>
      </span>
    </div>
    <!-- The demos are pills as the places of /ssr (pages/ssr.vue). They wrap into rows, and below the width sm they are one row
         in which only the chosen pill has its name. -->
    <div class="mt-3 flex gap-1 sm:flex-wrap sm:gap-1.5" role="tablist" aria-label="Demos" data-home-demo-tabs>
      <button
        v-for="item in demos" :id="`home-tab-${item.id}`" :key="item.id" type="button" role="tab" :aria-selected="demo === item.id" aria-controls="home-demo-panel"
        class="flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-3"
        :class="pill(demo === item.id)" :data-demo-tab="item.id" :title="item.label" @click="demo = item.id"
      >
        <UIcon :name="item.icon" class="size-4 shrink-0" />
        <span :class="demo === item.id ? '' : 'sr-only sm:not-sr-only'">{{ item.label }}</span>
      </button>
    </div>

    <div id="home-demo-panel" role="tabpanel" :aria-labelledby="`home-tab-${demo}`" class="mt-4">
      <p class="text-sm text-pretty text-toned">{{ current.text }}</p>

      <div class="mt-3 space-y-2 sm:mt-4 sm:space-y-3">
        <template v-if="demo === 'styles'">
          <div class="home-row">
            <span class="home-row-label">Style</span>
            <!-- Plain buttons in one row that scrolls sideways: the names are too long for a segmented control. -->
            <div class="home-actions" role="group" aria-label="Style">
              <button v-for="choice in styleChoices" :key="choice.id" type="button" class="home-action" :aria-pressed="state.style === choice.id" :data-choice="choice.id" @click="state.style = choice.id">{{ choice.label }}</button>
            </div>
          </div>
          <p class="truncate text-sm text-muted sm:hidden" data-home-style-text>{{ currentStyle.short }}</p>
          <p class="hidden text-sm text-pretty text-muted sm:block" data-home-style-text>{{ currentStyle.text }}</p>
          <div class="home-row">
            <span class="home-row-label">Colors</span>
            <div class="home-choices" role="group" aria-label="Color scheme of the map">
              <button v-for="choice in (['light', 'dark'] as const)" :key="choice" type="button" class="home-choice capitalize" :aria-pressed="scheme === choice" :data-choice="choice" @click="scheme = choice">{{ choice }}</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Names</span>
            <div class="home-choices" role="group" aria-label="Language of the names">
              <button v-for="choice in languageChoices" :key="choice.id" type="button" class="home-choice" :aria-pressed="state.language === choice.id" :data-choice="choice.id || 'local'" :lang="choice.id || undefined" @click="state.language = choice.id">{{ choice.label }}</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Projection</span>
            <div class="flex min-w-0 items-center gap-2">
            <div class="home-choices" role="group" aria-label="Projection">
              <button v-for="choice in projectionChoices" :key="choice.id" type="button" class="home-choice" :disabled="server && choice.id === 'equal-earth'" :aria-pressed="state.projection === choice.id" :data-choice="choice.id" @click="state.projection = choice.id">{{ choice.label }}</button>
            </div>
            <button v-if="state.projection === 'globe' && !server" type="button" class="home-action" data-choice="spin" @click="spin"><UIcon name="i-lucide-rotate-3d" class="size-4" />Spin</button>
            </div>
          </div>
        </template>

        <template v-else-if="demo === 'markers'">
          <div class="home-row">
            <span class="home-row-label">Markers</span>
            <div class="home-choices" role="group" aria-label="Number of markers">
              <button v-for="choice in countChoices" :key="choice" type="button" class="home-choice figure-text" :aria-pressed="state.count === choice" :data-choice="choice" @click="state.count = choice">{{ choice.toLocaleString('en') }}</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Template</span>
            <div class="home-choices" role="group" aria-label="Template of the marker">
              <button v-for="choice in shapeChoices" :key="choice.id" type="button" class="home-choice" :aria-pressed="state.shape === choice.id" :data-choice="choice.id" @click="state.shape = choice.id">{{ choice.label }}</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Colors</span>
            <div class="home-choices" role="group" aria-label="Colors of the markers">
              <button v-for="choice in paletteChoices" :key="choice.id" type="button" class="home-choice" :aria-pressed="state.palette === choice.id" :data-choice="choice.id" @click="state.palette = choice.id">
                <span class="flex" aria-hidden="true"><span v-for="(color, index) in choice.colors" :key="index" class="size-2.5" :style="{backgroundColor: color}" /></span>
                {{ choice.label }}
              </button>
            </div>
          </div>
          <label class="home-row">
            <span class="home-row-label">Size</span>
            <span class="flex items-center gap-3"><input v-model.number="state.markerSize" type="range" min="0.5" max="2" step="0.1" class="home-range" data-home-size-range><span class="figure-text w-10 text-end text-muted">{{ state.markerSize.toFixed(1) }}×</span></span>
          </label>
          <div class="home-row">
            <span class="home-row-label">Yours</span>
            <div class="home-actions">
              <span class="text-sm text-muted" data-home-added>{{ state.added.length ? `${state.added.length} added with a click.` : 'Click the map to add one.' }}</span>
              <button v-if="state.added.length" type="button" class="home-action" @click="state.added = []">Clear</button>
            </div>
          </div>
        </template>

        <template v-else-if="demo === 'terrain'">
          <div class="home-row">
            <span class="home-row-label">3D terrain</span>
            <div class="home-choices" role="group" aria-label="3D terrain">
              <button type="button" class="home-choice" :aria-pressed="state.terrain" data-choice="terrain-on" @click="state.terrain = true">On</button>
              <button type="button" class="home-choice" :aria-pressed="!state.terrain" data-choice="terrain-off" @click="state.terrain = false">Off</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Exaggeration</span>
            <div class="home-choices" role="group" aria-label="Exaggeration of the terrain">
              <button v-for="choice in exaggerationChoices" :key="choice" type="button" class="home-choice figure-text" :disabled="!state.terrain" :aria-pressed="state.exaggeration === choice" :data-choice="`x${choice}`" @click="state.exaggeration = choice">{{ choice }}×</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Contour lines</span>
            <div class="home-choices" role="group" aria-label="Contour lines">
              <button type="button" class="home-choice" :aria-pressed="state.contours" data-choice="contours-on" @click="state.contours = true">On</button>
              <button type="button" class="home-choice" :aria-pressed="!state.contours" data-choice="contours-off" @click="state.contours = false">Off</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Unit</span>
            <div class="home-choices" role="group" aria-label="Unit of the contour lines and the peaks">
              <button type="button" class="home-choice" :aria-pressed="state.unit === 'm'" data-choice="unit-m" @click="state.unit = 'm'">Meters</button>
              <button type="button" class="home-choice" :aria-pressed="state.unit === 'ft'" data-choice="unit-ft" @click="state.unit = 'ft'">Feet</button>
            </div>
          </div>
        </template>

        <template v-else-if="demo === 'buildings'">
          <div class="home-row">
            <span class="home-row-label">Colors</span>
            <div class="home-choices" role="group" aria-label="Colors of the buildings">
              <button type="button" class="home-choice" :aria-pressed="state.seedColors" data-choice="seed-colors" @click="state.seedColors = true">One for each building</button>
              <button type="button" class="home-choice" :aria-pressed="!state.seedColors" data-choice="one-color" @click="state.seedColors = false">One for all</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Corners</span>
            <div class="home-choices" role="group" aria-label="Corners of the buildings">
              <button type="button" class="home-choice" :aria-pressed="state.rounded" :disabled="state.roof !== 'flat'" data-choice="rounded" @click="state.rounded = true">Rounded</button>
              <button type="button" class="home-choice" :aria-pressed="!state.rounded" :disabled="state.roof !== 'flat'" data-choice="sharp" @click="state.rounded = false">Sharp</button>
            </div>
          </div>
          <div class="home-row">
            <span class="home-row-label">Roofs</span>
            <div class="home-choices" role="group" aria-label="Shape of the roofs">
              <button v-for="choice in roofChoices" :key="choice.id" type="button" class="home-choice" :disabled="server && choice.id !== 'flat'" :aria-pressed="state.roof === choice.id" :data-choice="`roof-${choice.id}`" @click="state.roof = choice.id">{{ choice.label }}</button>
            </div>
          </div>
        </template>

        <template v-else-if="demo === 'camera'">
          <label v-for="slider in sliders" :key="slider.field" class="home-row">
            <span class="home-row-label">{{ slider.label }}</span>
            <span class="flex items-center gap-3">
              <input type="range" :min="slider.min" :max="slider.max" :step="slider.step" :value="view?.[slider.field] ?? 0" class="home-range" :data-home-slider="slider.field" @input="set(slider.field, $event)">
              <span class="figure-text w-12 text-end text-muted">{{ (view?.[slider.field] ?? 0).toFixed(slider.field === 'zoom' ? 1 : 0) }}{{ slider.unit }}</span>
            </span>
          </label>
          <div class="home-row">
            <span class="home-row-label">Fly to</span>
            <div class="home-actions">
              <button v-for="place in placeChoices" :key="place.label" type="button" class="home-action" :data-choice="`place-${place.label}`" @click="flyTo(place.camera)">{{ place.label }}</button>
            </div>
          </div>
          <p class="figure-text text-muted" data-home-view>state.view.center: [{{ view ? `${degrees(view.center[0])}, ${degrees(view.center[1])}` : '…' }}]</p>
        </template>

        <template v-else-if="demo === 'worker'">
          <div class="home-row">
            <span class="home-row-label">Thread</span>
            <span class="text-sm text-toned" data-home-renderer :data-renderer="renderer">{{ rendererText }}</span>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <UButton icon="i-lucide-hourglass" size="sm" :disabled="blocked === 'turning'" data-home-block @click="block">Block the page for 2 seconds</UButton>
          </div>
          <div>
            <div class="flex justify-between gap-3 figure-text text-muted"><span>Frames of the page</span><span data-home-frames>{{ frames.toLocaleString('en') }}</span></div>
            <div class="relative mt-1 h-3 rounded-full border border-accented bg-(--site-sheet)" aria-hidden="true"><div class="absolute inset-y-0 w-3 rounded-full bg-primary" :style="{left: `calc(${(frames % 120) / 120} * (100% - 0.75rem))`}" /></div>
          </div>
          <p class="min-h-10 text-sm text-muted" role="status">
            <template v-if="blocked === 'done'">The page was busy for 2 seconds, and the bar stood still. {{ renderer === 'main' ? 'The map stopped with it, because it draws on the thread of the page.' : 'The map in its worker kept turning.' }}</template>
            <template v-else-if="blocked === 'still'">The page was busy for 2 seconds. The map did not turn, because it has not loaded or your system asks for reduced motion.</template>
            <template v-else>Watch the map while the bar stands still.</template>
          </p>
        </template>

        <template v-else>
          <!-- A fixed height with its own scroll, so that an answer does not move the panel or the page. -->
          <div class="h-44 overflow-y-auto border border-accented bg-(--site-sheet) p-3 text-sm" role="status" data-home-answer>
            <p v-if="!answer" class="text-muted">Nothing is asked yet. Click a road, a lake or a village.</p>
            <p v-else-if="answer === 'asking'" class="text-muted">Asking the map…</p>
            <template v-else>
              <p class="figure-text text-muted">[{{ degrees(answer.lngLat[0]) }}, {{ degrees(answer.lngLat[1]) }}]</p>
              <p class="mt-1 text-highlighted"><span class="font-medium">queryElevation:</span> {{ answer.elevation === null ? 'no elevation here' : `${Math.round(answer.elevation).toLocaleString('en')} m` }}</p>
              <p class="mt-2 font-medium text-highlighted">queryFeatures:</p>
              <ul class="mt-1 space-y-0.5">
                <li v-for="feature in answer.features" :key="feature.layer" class="flex justify-between gap-3"><span class="truncate text-toned">{{ feature.name || '(no name)' }}</span><span class="figure-text shrink-0 text-muted">{{ feature.layer }} · {{ feature.type }}</span></li>
                <li v-if="!answer.features.length" class="text-muted">No style layer draws a feature here.</li>
              </ul>
            </template>
          </div>
        </template>

      </div>

      <div class="mt-5 border border-accented bg-(--site-pre-bg)">
        <div class="flex items-center justify-between gap-3 border-b border-accented bg-(--site-pre-header-bg) py-1 ps-3 pe-1">
          <span class="label-text text-muted">The code of this map</span>
          <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-image-down" :loading="saving" data-home-save @click="save">Save as PNG</UButton>
        </div>
        <HomeCode :code="lines" :mark="marking" class="p-3" data-home-code />
      </div>
      <p class="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        <UButton :to="current.link" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">{{ current.linkLabel }}</UButton>
        <UButton to="/play" variant="link" color="neutral" trailing-icon="i-lucide-arrow-right" class="px-0">Edit a map in the playground</UButton>
      </p>
    </div>
    </fieldset>
  </section>
</template>

<style>
/* .home-tab: the tabs of the code of components/home/HomeFrameworks.vue. */
.home-tab { display: flex; align-items: center; justify-content: center; gap: 0.375rem; padding: 0.5rem 0.25rem; font-size: 0.8125rem; font-weight: 500; color: var(--ui-text-muted); background: var(--ui-bg); }
.home-tab:hover { color: var(--ui-text-highlighted); }
.home-tab[aria-selected="true"] { color: var(--ui-primary); background: var(--site-sheet); box-shadow: inset 0 -2px 0 var(--ui-primary); }
.home-tab:focus-visible, .home-choice:focus-visible, .home-action:focus-visible { outline: 2px solid var(--ui-primary); outline-offset: -2px; }
.home-fields { display: contents; }
.home-fields:disabled .home-action, .home-fields:disabled .home-range { opacity: 0.4; cursor: not-allowed; }
.home-fields:disabled [role="tab"] { cursor: not-allowed; }
.home-row { display: grid; grid-template-columns: 6.25rem minmax(0, 1fr); align-items: center; gap: 0.5rem; }
.home-row-label { font-family: var(--font-mono); font-size: 0.6875rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ui-text-muted); }
/* A group of choices is a segmented control: rounded, in one row that scrolls sideways when it is wider than the panel. */
.home-choices { display: flex; width: fit-content; max-width: 100%; overflow-x: auto; scrollbar-width: none; gap: 0.125rem; padding: 0.1875rem; border: 1px solid var(--ui-border-accented); border-radius: 9999px; background: var(--ui-bg-muted); }
.home-choices::-webkit-scrollbar { display: none; }
.home-choice { display: inline-flex; flex-shrink: 0; align-items: center; gap: 0.375rem; min-height: 1.75rem; padding: 0.125rem 0.75rem; font-size: 0.8125rem; white-space: nowrap; border-radius: 9999px; color: var(--ui-text-toned); transition: background-color 0.15s, color 0.15s; }
.home-choice:hover:not(:disabled, [aria-pressed="true"]) { color: var(--ui-text-highlighted); background: var(--ui-bg-accented); }
/* The chosen segment has the survey color. Contrast of its text on it: 5.1 in the light mode and 6.8 in the dark mode (main.css). */
.home-choice[aria-pressed="true"] { background: var(--ui-primary); color: var(--ui-text-inverted); }
.home-choice:disabled { opacity: 0.4; cursor: not-allowed; }
/* Buttons that act (a flight, Spin, Clear): rounded as the controls of the map, in one row that scrolls sideways. */
.home-actions { display: flex; min-width: 0; overflow-x: auto; scrollbar-width: none; gap: 0.375rem; }
.home-actions::-webkit-scrollbar { display: none; }
.home-action { display: inline-flex; flex-shrink: 0; align-items: center; gap: 0.375rem; min-height: 1.875rem; padding: 0.125rem 0.75rem; font-size: 0.8125rem; white-space: nowrap; border: 1px solid var(--ui-border-accented); border-radius: 9999px; background: var(--ui-bg); color: var(--ui-text-toned); }
.home-action:hover:not([aria-pressed="true"]) { border-color: var(--ui-primary); color: var(--ui-primary); }
.home-action[aria-pressed="true"] { border-color: var(--ui-primary); background: color-mix(in oklab, var(--ui-primary) 10%, transparent); color: var(--ui-text-highlighted); }
/* Below the width sm the rows are closer and their labels narrower. */
@media (max-width: 639.98px) {
  .home-row { grid-template-columns: 5.25rem minmax(0, 1fr); gap: 0.375rem; }
  .home-choice, .home-action { min-height: 1.625rem; padding-inline: 0.625rem; }
}
.home-range { flex: 1; min-width: 0; accent-color: var(--ui-primary); }
</style>
