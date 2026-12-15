<!--
  The panel beside the map of the home page. One set of compact controls changes one scene (utils/home-scenes.ts): the
  style and each property of its global state, the view, the stars, 3D terrain, a layer of buildings, markers, what a
  click does, a replay of flights, the server render and the thread that draws. A click on the map shows what is there in a popup (HomeMap.vue). Each change sets the props of the map (`update:mapProps`); the camera moves only
  for a projection, a style on a globe or a place (`update:camera`). Below the controls is the description of
  `@map-jr/map-jr-gl` that makes the same map; a line that a change made is marked for a moment.

  `map` gives the map once it has loaded, `view` is its view, and `renderer` is the thread
  that draws it (components/home/HomeMap.vue). `mapState` is the state of the map: until it is "idle" the controls are
  disabled (they stay in their places, so that the layout does not move when the map has loaded), and a line says why.

  The section "Server render" shows the SVG of the server renderer for the scene in place of the live map, and a
  checkbox applies the settings of the style for the server render (`update:tuned`). Choices that the server renderer
  draws in another way are disabled while it shows. The sections "Server render" and "Worker" are not open at once,
  because the worker section needs the live map.
-->
<script setup lang="ts">
import type {AccordionItem} from '@nuxt/ui';
import {
    firstCamera, firstState, flightPlaces, languageChoices, markerCount, markerLimit, homePlaces, projectionCamera, projectionChoices, roofChoices,
    sceneCode, sceneProps, shapeChoices, styleChoices, styleOf, styleUrl, type Camera, type HomeClick, type HomeView, type SceneFlights, type StageView, type StyleId,
} from '~/utils/home-scenes';
import type {FlightCard, FlightController, FlightLive} from '~/utils/home-flights';

type Feature = {properties: Record<string, unknown>; layer: {id: string; type: string}; sourceLayer?: string};
type MapLike = {
    moveTo: (to: Record<string, unknown>) => void;
    preload?: (view: Record<string, unknown>) => Promise<boolean>;
    queryFeatures: (at: {x: number; y: number}) => Promise<Feature[]>;
    queryElevation: (at: [number, number]) => Promise<number | null>;
    toBlob: (type?: string) => Promise<Blob>;
};
const props = defineProps<{map: () => MapLike | null; view?: HomeView; click?: HomeClick; renderer: string; mapState: string; pickedStyle?: {id: StyleId}; followEnded?: object}>();
const emit = defineEmits<{'update:mapProps': [Record<string, unknown>]; 'update:camera': [Camera]; 'update:scheme': ['light' | 'dark']; 'update:stageView': [StageView]; 'update:tuned': [boolean]; 'update:clickMode': ['popup' | 'marker']; engaged: []}>();

// The view of the stage: the live map, or the SVG of the server renderer for the same scene (components/home/HomeServerRender.vue).
const stageView = ref<StageView>('live');
const tuned = ref(false);
watch(stageView, next => emit('update:stageView', next));
watch(tuned, next => emit('update:tuned', next));
const server = computed(() => stageView.value === 'server');
const stageViews = [{value: 'live', label: 'Live map'}, {value: 'server', label: 'Server render'}] as const;

const state = reactive(firstState());
const style = computed(() => styleOf(state.style));
// A click on the map adds a marker when the section Click says so; otherwise the map shows a popup (HomeMap.vue).
watch(() => state.click, mode => emit('update:clickMode', mode));
// A click on a plane follows it (the section Flights), and a click elsewhere lets it go.
watch(() => props.click, click => {
    if (!click || state.flights && flights?.click(click.features)) return;
    if (state.click === 'marker' && markerCount(state) < markerLimit) state.clicks = [...state.clicks, click.lngLat];
});
// The control of the styles on the map sets the style of the panel too.
watch(() => props.pickedStyle, picked => { if (picked) state.style = picked.id; });
// The map ended its follow of a plane (a drag or a move of the camera).
watch(() => props.followEnded, () => flights?.followEnded());
const reads = (key: string) => (style.value.state as readonly string[]).includes(key);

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

// The sky of each style, fetched once: the prop `sky` replaces the whole sky of the style, so the stars go on top of it.
const skies = new Map<string, Promise<Record<string, unknown> | null>>();
const styleSky = ref<Record<string, unknown> | null | undefined>();
watch(() => state.style, async id => {
    styleSky.value = undefined;
    let sky = skies.get(id);
    if (!sky) skies.set(id, sky = fetch(styleUrl(id)).then(response => response.json()).then(json => json.sky ?? null).catch(() => null));
    const value = await sky;
    if (state.style === id) styleSky.value = value;
}, {immediate: true});

// The flights while they play: the module of the flights, the data of each poll, and the padding under the card.
const flightModule = shallowRef<typeof import('~/utils/home-flights')>();
const flightLive = shallowRef<FlightLive>();
const flightPadding = ref(0);
const sceneFlights = computed<SceneFlights | undefined>(() => flightModule.value && flightLive.value
    ? {parts: flightModule.value.flightParts(scheme.value), live: flightLive.value, padding: flightPadding.value} : undefined);
watch(() => sceneProps(state, styleSky.value, sceneFlights.value), next => emit('update:mapProps', next));

// The camera of the scene: the last place that the panel asked for. The code shows it as `initialView`.
const camera = shallowRef<Camera>(firstCamera);
const moveCamera = (next: Camera) => { camera.value = next; emit('update:camera', next); };

// A style on a globe (Elevation Satellite) brings the globe and its stars. Leaving it goes back to the flat map.
watch(() => state.style, (id, old) => {
    const next = styleOf(id), before = old ? styleOf(old) : undefined;
    if (next.globe && !before?.globe) {
        state.projection = 'globe';
        state.stars = true;
        moveCamera(projectionCamera('globe'));
    } else if (!next.globe && before?.globe) {
        state.projection = 'mercator';
        state.stars = false;
        moveCamera(projectionCamera('mercator'));
    }
    // Elevation has 3D terrain in the style.
    if (id === 'elevation') state.terrain = true;
});
// 3D terrain needs the elevation tiles of Elevation or Elevation Radar: turning it on in another style switches to Elevation.
function setTerrain(on: boolean) {
    if (on && !style.value.terrain) state.style = 'elevation';
    state.terrain = on;
}
const setProjection = (projection: typeof state.projection) => {
    state.projection = projection;
    moveCamera(projectionCamera(projection));
};
// The stars show only around the globe, so turning them on brings the globe.
watch(() => state.stars, on => { if (on && state.projection !== 'globe') setProjection('globe'); });
// The place of the last flight. It stays pressed until the view leaves it, as on /ssr; the path of the flight does not
// count, so the check starts when the view has reached the place.
const placeId = ref('');
let arrived = false;
const goTo = (place: keyof typeof homePlaces) => { flyTo(homePlaces[place]); placeId.value = place; arrived = false; };
// A place of "Fly to" first turns on what it shows, when the scene does not: the names in their own script for Cairo,
// and the style Elevation with its relief and contour lines for the Matterhorn.
function fly(place: typeof flightPlaces[number]) {
    const needs = 'needs' in place ? place.needs : undefined;
    if (needs === 'local-names') state.language = '';
    if (needs === 'contours') {
        state.style = 'elevation';
        state.relief = true;
        state.contours = true;
    }
    goTo(place.id);
}
// A hover over a place of "Fly to", or a focus from the keyboard, requests the tiles of its view, so that the first frame at the
// place after the click has them (`map.preload`). A newer call replaces the older one in the library, so a pointer that crosses
// several chips loads only the last. A place that first changes the scene (`needs`) is preloaded only when the scene is
// there already: its tiles are those of another style, and the change comes with the click. A touch screen has no hover,
// and there the flight waits for its tiles (`preload: true` in HomeMap.vue).
const sceneHas = (needs?: string) => needs === 'local-names' ? state.language === '' : needs === 'contours' ? state.style === 'elevation' && state.relief && state.contours : true;
function preview(place: typeof flightPlaces[number]) {
    const needs = 'needs' in place ? place.needs : undefined;
    if (!sceneHas(needs) || reducedMotion() || stageView.value !== 'live') return;
    const {center, zoom, bearing, pitch} = homePlaces[place.id] as Camera;
    void props.map()?.preload?.({center, zoom, bearing: bearing ?? 0, pitch: pitch ?? 0});
}
watch(() => props.view, view => {
    const place = placeId.value ? homePlaces[placeId.value as keyof typeof homePlaces] : undefined;
    if (!place || !view) return;
    const near = Math.abs(place.zoom - view.zoom) < 1 && Math.hypot(place.center[0] - view.center[0], place.center[1] - view.center[1]) < 360 / 2 ** view.zoom;
    if (near) arrived = true;
    else if (arrived) placeId.value = '';
});

// The lines of the description. The first lines of the page are not marked.
const lines = computed(() => sceneCode(state, scheme.value, camera.value, flightLive.value?.follow?.id));
const marking = ref(false);
watch(lines, () => { if (armed) marking.value = true; }, {flush: 'sync'});

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;


// The markers: a group spreads evenly over the bounds of the view, or over the bounds that the view would have at zoom 14
// when it is closer, so that a close view still gets a neighborhood of markers. The group grows over about 2.5 s, by a
// varied number in each frame, so the map takes in new data while it draws. When the system asks for reduced motion, the
// whole group arrives at once.
const adding = ref(false);
let markerSeed = 1;
let addFrame = 0;
function viewBounds(): [number, number, number, number] {
    const view = props.view ?? {...camera.value, bearing: 0, pitch: 0};
    const stage = document.querySelector('[data-home-map]')?.getBoundingClientRect();
    const width = stage?.width || 800, height = stage?.height || 600;
    // The size of a pixel at the zoom of the view, in Mercator units of a world of 1 by 1.
    const pixel = 1 / (512 * 2 ** Math.min(view.zoom, 14));
    const mercatorY = (lat: number) => 0.5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI);
    const latitude = (y: number) => 360 / Math.PI * Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) - 90;
    const y = mercatorY(view.center[1]);
    const halfWidth = Math.min(180, width / 2 * pixel * 360);
    return [view.center[0] - halfWidth, Math.max(-80, latitude(Math.min(1, y + height / 2 * pixel))), view.center[0] + halfWidth, Math.min(80, latitude(Math.max(0, y - height / 2 * pixel)))];
}
function addMarkers(amount: number) {
    const batch = reactive({seed: markerSeed++, bounds: viewBounds(), total: amount, count: 0});
    state.markers.push(batch);
    if (reducedMotion()) {
        batch.count = amount;
        return;
    }
    adding.value = true;
    const frames = 150;
    const grow = () => {
        batch.count = Math.min(amount, batch.count + Math.ceil(amount / frames * (0.3 + Math.random() * 1.4)));
        if (batch.count < amount) addFrame = requestAnimationFrame(grow);
        else adding.value = false;
    };
    addFrame = requestAnimationFrame(grow);
}
function clearMarkers() {
    cancelAnimationFrame(addFrame);
    adding.value = false;
    state.markers = [];
    state.clicks = [];
}
onBeforeUnmount(() => cancelAnimationFrame(addFrame));

// The flights: a replay of 15 minutes of air traffic over New York (utils/home-flights.ts). The module and the data
// (public/home/flights.json, about 690 KB with gzip) load when the visitor first turns the section on. The clock of the
// replay stops while the server render shows, because that is a still picture.
let flights: FlightController | undefined;
let flightData: Promise<[typeof import('~/utils/home-flights'), import('~/utils/home-flights').FlightData]> | undefined;
const flightsLoad = ref<'' | 'loading' | 'failed'>('');
const flightCard = shallowRef<FlightCard | null>(null);
async function setFlights(on: boolean) {
    state.flights = on;
    if (!on) {
        flights?.stop();
        flights = undefined;
        flightLive.value = undefined;
        flightCard.value = null;
        return;
    }
    goTo('Flights');
    flightsLoad.value = 'loading';
    flightData ??= Promise.all([
        import('~/utils/home-flights'),
        fetch('/home/flights.json').then(response => {
            if (!response.ok) throw new Error(`the data of the flights answered ${response.status}`);
            return response.json();
        }),
    ]);
    let module, data;
    try {
        [module, data] = await flightData;
    } catch {
        flightData = undefined;
        if (state.flights) flightsLoad.value = 'failed';
        return;
    }
    // The visitor turned the section off, or on again, while the data loaded.
    if (!state.flights || flights) return;
    flightsLoad.value = '';
    flightModule.value = module;
    flights = module.flightController(module.replayFeed(data, 4), {
        map: () => props.map() as never,
        set: live => { flightLive.value = live; },
        // The card renders, and then its height sets the padding: a move waits for both, because a change of padding stops it.
        settled: async () => { await nextTick(); await nextTick(); },
        onCard: next => { flightCard.value = next; },
    });
    if (!server.value) flights.start();
}
watch(server, on => { if (on) flights?.stop(); else flights?.start(); });
onBeforeUnmount(() => flights?.stop());
// On a narrow screen the card covers the bottom of the map, and the padding keeps the followed plane above it.
const cardElement = useTemplateRef<HTMLElement>('card');
watch(flightCard, () => {
    flightPadding.value = flightCard.value && matchMedia('(max-width: 640px)').matches ? (cardElement.value?.offsetHeight ?? 0) + 16 : 0;
}, {flush: 'post'});
const feet = (value: number) => `${Math.round(value).toLocaleString('en')} ft`;

// The view: sliders set one value, and a place is a flight (`flyTo`).
const sliders = [
    {field: 'zoom', label: 'Zoom', min: 0, max: 18, step: 0.1, unit: ''},
    {field: 'pitch', label: 'Pitch', min: 0, max: 85, step: 1, unit: '°'},
    {field: 'bearing', label: 'Bearing', min: -180, max: 180, step: 1, unit: '°'},
] as const;
const setView = (field: 'zoom' | 'pitch' | 'bearing', value: number | undefined) => value !== undefined && props.map()?.moveTo({[field]: value});
// A place is a flight of HomeMap.vue, or a cut when the system asks for reduced motion. A copy, so that the same place
// twice is a new camera.
function flyTo(to: Camera) {
    moveCamera({...to});
}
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

// The sections. Style and View are open at first.
const open = ref<string[]>(['style', 'view']);
// The sections Server render and Worker are not open at once: the worker section shows the live map moving while the
// page is busy, which a still SVG cannot show. Opening Worker closes Server render and goes back to the live map, and
// opening Server render closes Worker.
watch(open, (next, previous) => {
    const opened = next.filter(value => !previous.includes(value));
    if (opened.includes('thread')) {
        stageView.value = 'live';
        if (next.includes('server')) open.value = next.filter(value => value !== 'server');
    } else if (opened.includes('server') && next.includes('thread')) {
        open.value = next.filter(value => value !== 'thread');
    }
});
const onOff = (on: boolean) => on ? 'On' : 'Off';
const sections = computed<AccordionItem[]>(() => [
    {value: 'style', slot: 'style', icon: 'i-lucide-palette', label: 'Style', summary: `${style.value.label} · ${scheme.value}`},
    {value: 'view', slot: 'view', icon: 'i-lucide-video', label: 'View', summary: projectionChoices.find(item => item.id === state.projection)!.label},
    {value: 'sky', slot: 'sky', icon: 'i-lucide-sparkles', label: 'Stars', summary: onOff(state.stars)},
    {value: 'terrain', slot: 'terrain', icon: 'i-lucide-mountain', label: '3D terrain', summary: onOff(style.value.terrain && state.terrain)},
    {value: 'buildings', slot: 'buildings', icon: 'i-lucide-building-2', label: 'Buildings', summary: style.value.buildings ? onOff(state.buildings) : 'Not in this style'},
    {value: 'flights', slot: 'flights', icon: 'i-lucide-plane', label: 'Flights', summary: state.flights ? (flightCard.value ? `${flightCard.value.following ? 'Following' : 'Selected'} ${flightCard.value.name}` : 'On') : 'Off'},
    {value: 'markers', slot: 'markers', icon: 'i-lucide-map-pin', label: 'Markers', summary: markerCount(state) ? markerCount(state).toLocaleString('en') : 'None'},
    {value: 'click', slot: 'click', icon: 'i-lucide-mouse-pointer-click', label: 'Click', summary: state.click === 'popup' ? 'Popup' : 'Adds a marker'},
    {value: 'server', slot: 'server', icon: 'i-lucide-server', label: 'Server render', summary: server.value ? (tuned.value ? 'Showing, first view' : 'Showing') : 'Off'},
    {value: 'thread', slot: 'thread', icon: 'i-lucide-cpu', label: 'Worker', summary: props.renderer === 'worker' ? 'Draws in a worker' : props.renderer === 'main' ? 'Draws on the page' : '…'},
]);

// The worker section: the bar moves one step in each frame of the page, so it stands still while the page is blocked.
const blocked = ref<'' | 'turning' | 'done' | 'still'>('');
const frames = ref(0);
let frame = 0;
const tick = () => { frames.value++; frame = requestAnimationFrame(tick); };
watch(() => open.value.includes('thread'), on => {
    cancelAnimationFrame(frame);
    if (on) frame = requestAnimationFrame(tick);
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
const waiting = computed(() => props.mapState !== 'idle');
const waitingText = computed(() => props.mapState === 'error' ? 'The map could not load, so these do nothing.' : 'The map is loading, so these wait for it.');
const degrees = (value: number) => value.toLocaleString('en', {maximumFractionDigits: 4});

// The layout of a row: a label in the mono face and its control.
const row = 'grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2';
const rowLabel = 'label-text text-muted';
const note = 'text-xs text-pretty text-muted';
</script>

<template>
  <section aria-label="Try it on the map" data-home-demo @pointerdown.capture.once="emit('engaged')" @keydown.capture.once="emit('engaged')">
    <!-- Says why the controls are disabled. The map shows its own sign of loading (HomeMap.vue). -->
    <p class="sr-only" role="status" data-home-waiting>{{ waiting ? waitingText : '' }}</p>
    <fieldset class="contents" :disabled="waiting" data-home-fields>
      <UAccordion
        v-model="open" type="multiple" :items="sections" class="border-y border-accented"
        :ui="{item: 'border-accented', trigger: 'py-2.5 gap-2 text-[0.8125rem]', leadingIcon: 'size-4 text-muted', label: 'flex min-w-0 flex-1', trailingIcon: 'size-4 ms-0 text-muted', body: 'pb-4 pt-0.5 space-y-2.5'}"
      >
        <template #default="{item}">
          <span class="flex min-w-0 flex-1 items-baseline justify-between gap-3">
            <span class="text-highlighted">{{ item.label }}</span>
            <span class="truncate text-xs font-normal text-muted">{{ item.summary }}</span>
          </span>
        </template>

        <template #style-body>
          <USelect
            v-model="state.style" :items="styleChoices.map(item => ({value: item.id, label: item.label, description: item.text}))" size="sm" class="w-full rounded-full"
            :ui="{content: 'min-w-fit', itemLabel: 'font-medium text-highlighted', itemDescription: 'text-xs', value: 'font-medium text-highlighted'}" aria-label="Style" data-home-style
          />
          <div :class="row">
            <span :class="rowLabel">Colors</span>
            <SegmentedControl v-model="scheme" :items="[{value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}]" label="Color scheme of the map" />
          </div>
          <div :class="row">
            <span :class="rowLabel">Language</span>
            <USelect :items="languageChoices.map(item => ({...item, value: item.value || 'local'}))" size="xs" class="w-36 rounded-full" aria-label="Language of the names" :model-value="state.language || 'local'" @update:model-value="state.language = $event === 'local' ? '' : String($event)" />
          </div>
          <div v-if="reads('imagery')" :class="row">
            <span :class="rowLabel">Imagery</span>
            <SegmentedControl v-model="state.imagery" :items="[{value: 'day', label: 'Day'}, {value: 'night', label: 'Night'}, {value: 'auto', label: 'Auto', title: 'Day in the light scheme, night in the dark one'}]" label="Imagery" />
          </div>
          <div v-if="reads('overlay')" :class="row">
            <span :class="rowLabel">Overlay</span>
            <SegmentedControl v-model="state.overlay" :items="[{value: 'radar', label: 'Radar'}, {value: 'atlas', label: 'Atlas'}, {value: 'none', label: 'None'}]" label="Overlay" />
          </div>
          <div v-if="reads('relief')" :class="row">
            <span :class="rowLabel">Relief</span>
            <USwitch v-model="state.relief" size="sm" aria-label="Relief" />
          </div>
          <div v-if="reads('contours')" :class="row">
            <span :class="rowLabel">Contours</span>
            <USwitch v-model="state.contours" size="sm" :disabled="!state.relief" aria-label="Contour lines" />
          </div>
          <div v-if="reads('elevation-unit')" :class="row">
            <span :class="rowLabel">Unit</span>
            <SegmentedControl v-model="state.unit" :items="[{value: 'ft', label: 'Feet'}, {value: 'm', label: 'Meters'}]" label="Unit of the elevation" />
          </div>
          <ULink to="/styles" class="inline-block text-xs font-medium text-primary hover:underline">The styles and their global state →</ULink>
        </template>

        <template #view-body>
          <div class="space-y-2.5">
            <div :class="rowLabel">Projection</div>
            <span class="flex min-w-0 items-center gap-2">
              <SegmentedControl
                :model-value="state.projection" :items="projectionChoices.map(item => ({value: item.id, label: item.label, disabled: server && item.flat, title: item.id === 'lambert-conformal-conic' ? 'Lambert conformal conic' : item.id === 'albers' ? 'Albers equal-area conic' : undefined}))" label="Projection"
                @update:model-value="setProjection"
              />
              <UButton class="rounded-full" v-if="state.projection === 'globe' && !server" size="xs" color="neutral" variant="ghost" icon="i-lucide-rotate-3d" aria-label="Spin the globe" data-choice="spin" @click="spin" />
            </span>
          </div>
          <div v-for="slider in sliders" :key="slider.field" :class="row">
            <span :class="rowLabel">{{ slider.label }}</span>
            <span class="flex items-center gap-3">
              <USlider :model-value="view?.[slider.field] ?? 0" :min="slider.min" :max="slider.max" :step="slider.step" size="xs" class="flex-1" :aria-label="slider.label" :data-home-slider="slider.field" @update:model-value="setView(slider.field, $event as number)" />
              <span class="figure-text w-11 text-end text-muted">{{ (view?.[slider.field] ?? 0).toFixed(slider.field === 'zoom' ? 1 : 0) }}{{ slider.unit }}</span>
            </span>
          </div>
          <div class="space-y-2.5 pt-1">
            <div :class="rowLabel">Fly to</div>
            <PlaceChips :places="flightPlaces" :model-value="placeId" size="xs" class="flex-wrap" @pick="fly" @preview="preview" />
          </div>
          <p class="figure-text text-muted" data-home-view>state.view.center: [{{ view ? `${degrees(view.center[0])}, ${degrees(view.center[1])}` : '…' }}]</p>
        </template>

        <template #sky-body>
          <div :class="row">
            <span :class="rowLabel">Stars</span>
            <USwitch v-model="state.stars" size="sm" aria-label="Stars" />
          </div>
          <div :class="row">
            <span :class="rowLabel">Brightness</span>
            <USlider v-model="state.starIntensity" :min="0" :max="1" :step="0.05" size="xs" :disabled="!state.stars" aria-label="Brightness of the stars" />
          </div>
          <div :class="row">
            <span :class="rowLabel">Milky Way</span>
            <USlider v-model="state.milkyWay" :min="0" :max="1" :step="0.05" size="xs" :disabled="!state.stars" aria-label="Brightness of the Milky Way" />
          </div>
          <p :class="note">The stars fill the space around the globe and fade out from zoom 3 to 5, so turning them on shows the globe.</p>
        </template>

        <template #terrain-body>
          <div :class="row">
            <span :class="rowLabel">3D terrain</span>
            <USwitch :model-value="style.terrain && state.terrain" size="sm" aria-label="3D terrain" @update:model-value="setTerrain" />
          </div>
          <div :class="row">
            <span :class="rowLabel">Exaggeration</span>
            <span class="flex items-center gap-3">
              <USlider v-model="state.exaggeration" :min="0.5" :max="3" :step="0.1" size="xs" class="flex-1" :disabled="!(style.terrain && state.terrain)" aria-label="Exaggeration of the terrain" />
              <span class="figure-text w-11 text-end text-muted">{{ state.exaggeration.toFixed(1) }}×</span>
            </span>
          </div>
          <p v-if="!style.terrain" :class="note">{{ style.label }} has no elevation tiles, so turning 3D terrain on switches to Elevation.</p>
          <UButton class="rounded-full" size="xs" color="neutral" variant="outline" icon="i-lucide-navigation" @click="setTerrain(true); goTo('Matterhorn')">Go to the Matterhorn</UButton>
        </template>

        <template #buildings-body>
          <template v-if="style.buildings">
            <div :class="row">
              <span :class="rowLabel">My layer</span>
              <USwitch v-model="state.buildings" size="sm" aria-label="A fill-extrusion layer of buildings" />
            </div>
            <div :class="row">
              <span :class="rowLabel">Colors</span>
              <SegmentedControl v-model="state.seedColors" :items="[{value: true, label: 'By seed'}, {value: false, label: 'One'}]" label="Colors of the buildings" />
            </div>
            <div :class="row">
              <span :class="rowLabel">Corners</span>
              <SegmentedControl v-model="state.rounded" :items="[{value: true, label: 'Rounded', disabled: state.roof !== 'flat'}, {value: false, label: 'Sharp', disabled: state.roof !== 'flat'}]" label="Corners of the buildings" />
            </div>
            <div :class="row">
              <span :class="rowLabel">Roofs</span>
              <SegmentedControl v-model="state.roof" :items="roofChoices.map(item => ({value: item.id, label: item.label, disabled: server && item.id !== 'flat'}))" label="Shape of the roofs" />
            </div>
            <p :class="note">Each building takes its color from its seed (<code>geometrySeed</code>). The layer keeps the map below zoom 15.5, where the style draws its own buildings.</p>
            <UButton class="rounded-full" size="xs" color="neutral" variant="outline" icon="i-lucide-navigation" @click="state.buildings = true; goTo('Midtown')">Go to Midtown Manhattan</UButton>
          </template>
          <p v-else :class="note">This style has no buildings. Elevation Zero, Elevation and Elevation Radar have them.</p>
        </template>

        <template #flights-body>
          <div :class="row">
            <span :class="rowLabel">Flights</span>
            <USwitch :model-value="state.flights" size="sm" :disabled="server" aria-label="A replay of flights over New York" data-home-flights @update:model-value="setFlights" />
          </div>
          <p v-if="state.flights && flightsLoad" class="text-xs text-toned" role="status" data-home-flights-load>{{ flightsLoad === 'loading' ? 'Loading the positions…' : 'The positions did not load. Turn the switch off and on to try again.' }}</p>
          <p :class="note">A replay of 15 minutes of air traffic over New York at four times the speed, with a new position for each aircraft once a second. Each aircraft is a point of a live source, which glides it to each new position (<code>glide</code>) and moves it on at its speed and heading until the next one arrives (<code>extrapolate</code>), so the planes move smoothly between the updates. A click on a plane keeps the camera on it (<code>follow</code>) until you drag the map.</p>
        </template>

        <template #markers-body>
          <div :class="row">
            <span :class="rowLabel">Add here</span>
            <span class="flex flex-wrap items-center gap-1.5">
              <UButton v-for="amount in [1000, 10000, 50000]" :key="amount" class="rounded-full" size="xs" color="neutral" variant="outline" icon="i-lucide-plus" :disabled="adding || markerCount(state) + amount > markerLimit" :data-home-add="amount" @click="addMarkers(amount)">{{ amount.toLocaleString('en') }}</UButton>
            </span>
          </div>
          <div :class="row">
            <span :class="rowLabel">On the map</span>
            <span class="flex items-center gap-2 text-xs text-toned" data-home-added>
              <span class="figure-text">{{ markerCount(state).toLocaleString('en') }}</span>
              <UButton v-if="markerCount(state)" class="rounded-full" size="xs" color="neutral" variant="ghost" icon="i-lucide-x" @click="clearMarkers">Clear</UButton>
            </span>
          </div>
          <div :class="row">
            <span :class="rowLabel">Template</span>
            <SegmentedControl v-model="state.shape" :items="shapeChoices.map(item => ({value: item.id, label: item.label}))" label="Template of the marker" />
          </div>
          <div :class="row">
            <span :class="rowLabel">Size</span>
            <span class="flex items-center gap-3">
              <USlider v-model="state.markerSize" :min="0.5" :max="2" :step="0.1" size="xs" class="flex-1" aria-label="Size of the markers" data-home-size-range />
              <span class="figure-text w-11 text-end text-muted">{{ state.markerSize.toFixed(1) }}×</span>
            </span>
          </div>
          <p :class="note">The markers spread evenly over the view (at most the area of zoom 14) and arrive over about 2.5 seconds (at once when your system asks for reduced motion), in one symbol layer. Each template fills its slots ({{ shapeChoices.find(item => item.id === state.shape)!.slots }}) from the data of each point.</p>
        </template>

        <template #click-body>
          <div :class="row">
            <span :class="rowLabel">A click</span>
            <SegmentedControl v-model="state.click" :items="[{value: 'popup', label: 'Shows a popup'}, {value: 'marker', label: 'Adds a marker'}]" label="What a click on the map does" />
          </div>
          <p :class="note">{{ state.click === 'popup' ? 'The popup shows the features that the map draws at the point (queryFeatures) and the height of the ground there (queryElevation), where the style has elevation tiles.' : 'Each click adds a point to the data of the markers, in the template of the section Markers.' }}</p>
        </template>

        <template #server-body>
          <div :class="row" data-home-stage>
            <span :class="rowLabel">Show</span>
            <SegmentedControl v-model="stageView" :items="stageViews" label="What the stage shows" />
          </div>
          <div :class="row">
            <span :class="rowLabel">First view</span>
            <span class="flex items-center gap-0.5">
              <UCheckbox v-model="tuned" :disabled="!server" size="sm" label="Settings of the style" data-home-tuned />
              <UPopover :content="{side: 'bottom', align: 'end'}">
            <UButton class="rounded-full" size="xs" color="neutral" variant="ghost" icon="i-lucide-info" aria-label="What the option First view does" data-home-tuned-info />
            <template #content>
            <div class="max-w-72 space-y-2 p-3 text-sm">
              <p>A page can show a server render as the first view of a map, until the map replaces it. This option applies the settings that the style has for that render, which keep the SVG small.</p>
              <ULink to="/ssr" class="text-primary hover:underline">Tune the first view</ULink>
            </div>
            </template>
          </UPopover>
            </span>
          </div>
          <p :class="note">The server renderer draws the same scene as SVG in Node.js or in Cloudflare Workers, with no browser. A page can show it until the map has loaded.</p>
        </template>
        <template #thread-body>
          <p class="text-xs text-toned" data-home-renderer :data-renderer="renderer">
            {{ renderer === 'worker' ? 'This map draws in a worker, so it keeps moving while the page is busy.' : renderer === 'main' ? 'In this browser the map draws on the thread of the page, so the map stops with the page.' : 'The map has not loaded yet.' }}
          </p>
          <div class="flex items-center gap-3">
            <UButton class="rounded-full" icon="i-lucide-hourglass" size="xs" :disabled="blocked === 'turning'" data-home-block @click="block">Block the page for 2 s</UButton>
            <div class="relative h-2.5 flex-1 rounded-full border border-accented bg-(--site-sheet)" aria-hidden="true"><div class="absolute inset-y-0 w-2.5 rounded-full bg-primary" :data-home-frames="frames" :style="{left: `calc(${(frames % 120) / 120} * (100% - 0.625rem))`}" /></div>
          </div>
          <p class="min-h-8 text-xs text-muted" role="status">
            <template v-if="blocked === 'done'">The page was busy for 2 seconds, and the bar stood still. {{ renderer === 'main' ? 'The map stopped with it.' : 'The map in its worker kept turning.' }}</template>
            <template v-else-if="blocked === 'still'">The page was busy for 2 seconds. The map did not turn, because it has not loaded or your system asks for reduced motion.</template>
            <template v-else>Watch the map while the bar stands still.</template>
          </p>
        </template>
      </UAccordion>

      <div class="mt-4 border border-accented bg-(--site-pre-bg)">
        <div class="flex items-center justify-between gap-3 border-b border-accented bg-(--site-pre-header-bg) py-1 ps-3 pe-1">
          <span class="label-text text-muted">The code of this map</span>
          <UButton class="rounded-full" size="xs" color="neutral" variant="ghost" icon="i-lucide-image-down" :loading="saving" data-home-save @click="save">Save as PNG</UButton>
        </div>
        <HomeCode :code="lines" :mark="marking" class="p-3" data-home-code />
      </div>
    </fieldset>
    <!-- The card of the selected flight, on the map: at the bottom left, or along the bottom above the attribution on a narrow
      screen, where it has one line (name, altitude and speed) so that it covers little of the map. -->
    <Teleport v-if="flightCard" to="[data-home-map]">
      <div ref="card" class="absolute inset-x-2 bottom-14 z-5 rounded-lg border border-accented bg-default/90 px-2.5 py-1.5 text-xs shadow-lg backdrop-blur sm:inset-x-auto sm:start-3 sm:bottom-9 sm:w-80 sm:px-3 sm:py-2.5" role="status" data-home-flight-card>
        <p class="flex items-center gap-2">
          <span class="size-2 shrink-0 rounded-full" :style="{backgroundColor: flightCard.color}" />
          <span class="font-display text-sm font-semibold text-highlighted sm:text-base">{{ flightCard.name }}</span>
          <span class="hidden min-w-0 truncate text-muted sm:inline">{{ flightCard.type }}</span>
          <span class="figure-text min-w-0 flex-1 truncate text-toned sm:hidden">{{ flightCard.alt === undefined ? '' : `${flightCard.alt < 0 ? 'Ground' : feet(flightCard.alt)} · ${Math.round(flightCard.gs ?? 0)} kt` }}</span>
          <span class="hidden flex-1 sm:block" />
          <UButton v-if="!flightCard.following && !flightCard.gone" class="rounded-full sm:hidden" size="xs" color="neutral" variant="ghost" icon="i-lucide-locate-fixed" aria-label="Follow" @click="flights?.follow()" />
          <UButton class="-me-1 rounded-full" size="xs" color="neutral" variant="ghost" icon="i-lucide-x" aria-label="Let the flight go" @click="flights?.deselect()" />
        </p>
        <div class="hidden sm:block">
          <p class="truncate text-toned">{{ [flightCard.airline, flightCard.reg && flightCard.reg !== flightCard.name ? flightCard.reg : ''].filter(Boolean).join(' · ') || flightCard.kind }}</p>
          <dl class="my-2 grid grid-cols-3 gap-2">
            <div><dt class="label-text text-[10px] text-muted">Altitude</dt><dd class="figure-text text-highlighted">{{ flightCard.alt === undefined ? '–' : flightCard.alt < 0 ? 'Ground' : feet(flightCard.alt) }}</dd></div>
            <div><dt class="label-text text-[10px] text-muted">Speed</dt><dd class="figure-text text-highlighted">{{ flightCard.gs === undefined ? '–' : `${Math.round(flightCard.gs)} kt` }}</dd></div>
            <div><dt class="label-text text-[10px] text-muted">Climb</dt><dd class="figure-text text-highlighted">{{ flightCard.vr === undefined ? '–' : `${flightCard.vr > 50 ? '▲' : flightCard.vr < -50 ? '▼' : ''} ${Math.abs(Math.round(flightCard.vr)).toLocaleString('en')} ft/min` }}</dd></div>
          </dl>
          <p class="flex items-center gap-2 text-muted">
            <span class="min-w-0 flex-1 truncate">{{ flightCard.story }}</span>
            <UButton v-if="!flightCard.following && !flightCard.gone" class="rounded-full" size="xs" color="neutral" variant="outline" icon="i-lucide-locate-fixed" @click="flights?.follow()">Follow</UButton>
          </p>
        </div>
      </div>
    </Teleport>
    <p class="mt-3 flex flex-wrap gap-x-5 gap-y-1">
      <UButton to="/guide/getting-started" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Make this map</UButton>
      <UButton to="/play" variant="link" color="neutral" trailing-icon="i-lucide-arrow-right" class="px-0">Edit a map in the playground</UButton>
    </p>
  </section>
</template>
