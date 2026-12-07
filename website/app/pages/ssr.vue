<!--
  /ssr: the visitor tunes the server render (the first view) of a style. The page renders the first view in the
  browser with `renderFirstView` of `@map-jr/map-jr-gl/server`, shows it over the live map of the same view, and gives
  the size of the HTML before and after gzip. The table of the layers gives the bytes of each layer and the changes of
  `map-jr:ssr` for it (hidden, minzoom, simplify, minSize). The page suggests changes from the layers of the style and
  from the bytes of the view, and the visitor copies the result as the `ssr` prop of the Vue component, as the options
  of `renderFirstView` or as the metadata of the style. The logic is in utils/ssr-tune.ts.

  The page renders two first views for each view: the style as it is (with its own `map-jr:ssr`) and the style with the
  changes of the visitor. The preview is a sandboxed iframe without scripts, because the HTML comes from a style that
  anyone can name in the address. The address keeps the style URL, the view, the size and the changes.
-->
<script setup lang="ts">
import {
    bytesByLayer, changeKeys, codeOf, effective, firstViewDefault, formatBytes, gzipBytes, layersOf, layersOfWarnings,
    overridesOf, places, presetStyles, styleWithChanges, suggest, suggestionKinds, zoomSteps,
    type Change, type ChangeKey, type LayerInfo, type Suggestion, type SuggestionKind,
} from '~/utils/ssr-tune';

useSeoMeta({title: 'Tune the first view', description: 'Tune the server render of a style: preview the first view, measure its size, and copy the overrides to your map.'});

// --- The style ---------------------------------------------------------------------------------------------------

const styleUrl = ref(presetStyles[0]!.url);
const urlField = ref(styleUrl.value);
// A style that the visitor pastes as JSON. It takes the place of the URL and is not kept in the address.
const pasted = ref<unknown>();
const pasting = ref(false);
const pasteText = ref('');
const styleJson = shallowRef<unknown>();
const styleError = ref('');
const layers = computed<LayerInfo[]>(() => layersOf(styleJson.value));
// The style that the render and the map get: the pasted object or the URL.
const styleInput = computed<unknown>(() => pasted.value ?? styleUrl.value);
const styleLabel = computed(() => pasted.value ? 'the pasted style' : styleUrl.value);

let styleRequest = 0;
async function loadStyle() {
    const request = ++styleRequest;
    styleError.value = '';
    if (pasted.value) { styleJson.value = pasted.value; return; }
    try {
        const response = await fetch(styleUrl.value);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const json = await response.json();
        if (request !== styleRequest) return;
        if (!Array.isArray(json?.layers)) throw new Error('the response is not a style: it has no "layers"');
        styleJson.value = json;
    } catch (error) {
        if (request !== styleRequest) return;
        styleJson.value = undefined;
        styleError.value = `The style could not be loaded (${error instanceof Error ? error.message : error}). Check the URL, and that its host allows requests from other sites (CORS).`;
    }
}
function useUrl(url: string) {
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed)) { styleError.value = 'Enter the URL of a style that starts with https://.'; return; }
    pasted.value = undefined;
    styleUrl.value = urlField.value = trimmed;
    changes.value = {};
}
function usePasted() {
    try {
        const json = JSON.parse(pasteText.value);
        if (!Array.isArray(json?.layers)) throw new Error('it has no "layers"');
        pasted.value = json;
        pasting.value = false;
        changes.value = {};
        loadStyle();
    } catch (error) {
        styleError.value = `The JSON is not a style (${error instanceof Error ? error.message : error}).`;
    }
}

// --- The view ----------------------------------------------------------------------------------------------------

const placeId = ref(places[0]!.id);
const width = ref(800);
const height = ref(500);
const tileZoomOffset = ref(0);
const scheme = ref<'light' | 'dark'>('light');
// The view of the render. The live map follows `mapView`, and the render follows the map when it stops moving.
const center = ref<[number, number]>([...places[0]!.center]);
const zoom = ref(places[0]!.zoom);
const mapView = ref<{center: [number, number]; zoom: number; bearing: number; pitch: number}>({center: [...places[0]!.center], zoom: places[0]!.zoom, bearing: 0, pitch: 0});
const moving = ref(false);

function goTo(next: {center?: [number, number]; zoom?: number}, id?: string) {
    if (id) placeId.value = id;
    center.value = next.center ? [...next.center] : center.value;
    zoom.value = next.zoom ?? zoom.value;
    mapView.value = {center: [...center.value], zoom: zoom.value, bearing: 0, pitch: 0};
}
const currentPlace = computed(() => places.find(place => place.id === placeId.value));

let settle: ReturnType<typeof setTimeout> | undefined;
function onMapView(view: {center: [number, number]; zoom: number}) {
    const same = Math.abs(view.zoom - zoom.value) < 1e-6 && Math.abs(view.center[0] - center.value[0]) < 1e-7 && Math.abs(view.center[1] - center.value[1]) < 1e-7;
    if (same) return;
    moving.value = true;
    clearTimeout(settle);
    settle = setTimeout(() => {
        // A view that the render already has needs no render, so the first view shows again at once.
        if (Math.abs(view.zoom - zoom.value) < 1e-3 && Math.abs(view.center[0] - center.value[0]) < 1e-6 && Math.abs(view.center[1] - center.value[1]) < 1e-6) { moving.value = false; return; }
        center.value = [view.center[0], view.center[1]];
        zoom.value = view.zoom;
        // The place stays chosen only while the view is near it.
        const place = currentPlace.value;
        if (place && (Math.abs(place.zoom - view.zoom) > 0.5 || Math.hypot(place.center[0] - view.center[0], place.center[1] - view.center[1]) > 360 / 2 ** view.zoom)) placeId.value = '';
    }, 500);
}

// --- The changes -------------------------------------------------------------------------------------------------

const changes = ref<Record<string, Change>>({});
const overrides = computed(() => overridesOf(layers.value, changes.value));
const changedCount = computed(() => Object.keys(overrides.value).length);

function setChange(id: string, key: ChangeKey, value: Change[ChangeKey] | undefined) {
    const next = {...changes.value[id]};
    if (value === undefined || (typeof value === 'number' && !Number.isFinite(value))) delete next[key];
    else (next as Record<string, unknown>)[key] = value;
    const all = {...changes.value};
    if (Object.keys(next).length) all[id] = next; else delete all[id];
    changes.value = all;
}
function resetLayer(id: string) {
    const all = {...changes.value};
    delete all[id];
    changes.value = all;
}
function apply(list: Suggestion[]) {
    const all = {...changes.value};
    for (const suggestion of list) all[suggestion.layer] = {...all[suggestion.layer], ...suggestion.change};
    changes.value = all;
}
const numberOf = (event: Event) => {
    const value = (event.target as HTMLInputElement).value.trim();
    return value === '' ? undefined : Number(value);
};

// --- The renders -------------------------------------------------------------------------------------------------

type Render = {html: string; bytes: number; gzip: number; layers: Map<string, number>; other: number; tiles: number; ms: number; warnings: string[]};
const base = shallowRef<Render>();
const mine = shallowRef<Render>();
const rendering = ref(false);
const renderError = ref('');

let server: typeof import('@map-jr/map-jr-gl/server') | undefined;
// One render at a time: the page reads the warnings of a render from the console while it runs.
let queue: Promise<unknown> = Promise.resolve();
function render(options: Record<string, unknown>): Promise<Render> {
    const run = async () => {
        server ??= await import('@map-jr/map-jr-gl/server');
        const warnings: string[] = [];
        const warn = console.warn;
        console.warn = (...parts: unknown[]) => { warnings.push(parts.map(String).join(' ')); };
        const start = performance.now();
        try {
            const result = await server.renderFirstView({
                style: options.style, center: options.center as [number, number], zoom: options.zoom as number,
                width: options.width as number, height: options.height as number, colorScheme: options.scheme as 'light' | 'dark',
                tileZoomOffset: options.tileZoomOffset as number, overrides: options.overrides as Record<string, Change> | undefined,
                maxTiles: 400, timeout: 30_000,
            });
            const ms = performance.now() - start;
            const {layers, other} = bytesByLayer(result.html);
            return {html: result.html, bytes: new Blob([result.html]).size, gzip: await gzipBytes(result.html), layers, other, tiles: result.tiles.length, ms, warnings};
        } finally {
            console.warn = warn;
        }
    };
    const next = queue.then(run, run);
    queue = next.catch(() => undefined);
    return next;
}

const viewOptions = computed(() => ({
    style: styleInput.value, center: center.value, zoom: zoom.value, width: width.value, height: height.value,
    tileZoomOffset: tileZoomOffset.value, scheme: scheme.value,
}));

// A newer request replaces an older one: after each `await`, the page checks that its request is still the newest.
let renderRequest = 0;
async function renderAll(baseToo: boolean) {
    if (!styleJson.value) return;
    const request = ++renderRequest;
    rendering.value = true;
    renderError.value = '';
    try {
        const options = viewOptions.value;
        if (baseToo || !base.value) {
            const result = await render(options);
            if (request !== renderRequest) return;
            base.value = result;
        }
        const own = overrides.value;
        const result = Object.keys(own).length ? await render({...options, overrides: own}) : base.value!;
        if (request !== renderRequest) return;
        mine.value = result;
        moving.value = false;
    } catch (error) {
        if (request !== renderRequest) return;
        moving.value = false;
        renderError.value = `The render failed: ${error instanceof Error ? error.message : error}`;
    } finally {
        if (request === renderRequest) rendering.value = false;
    }
}
let timer: ReturnType<typeof setTimeout> | undefined;
const later = (baseToo: boolean) => {
    clearTimeout(timer);
    timer = setTimeout(() => renderAll(baseToo), 250);
};
// The style is not in this list: a new style loads first, and its layers start the render (the watch of `styleJson`).
watch(() => [center.value[0], center.value[1], zoom.value, width.value, height.value, tileZoomOffset.value, scheme.value], () => later(true));
// A size that is not a number, or out of the range of the render, goes back into the range.
watch([width, height], ([w, h]) => {
    const clamp = (value: number) => Number.isFinite(value) ? Math.min(4096, Math.max(100, Math.round(value))) : 500;
    if (clamp(w) !== w) width.value = clamp(w);
    if (clamp(h) !== h) height.value = clamp(h);
});
watch(styleJson, () => { base.value = mine.value = undefined; later(true); });
watch(overrides, () => later(false), {deep: true});
watch(styleInput, loadStyle);

const saved = computed(() => base.value && mine.value ? 1 - mine.value.gzip / base.value.gzip : 0);
const ownWarnings = computed(() => [...new Set(mine.value?.warnings ?? [])]);

// --- The suggestions ---------------------------------------------------------------------------------------------

const suggestions = computed<Suggestion[]>(() => {
    if (!base.value || !mine.value) return [];
    const total = mine.value.bytes || 1;
    return suggest({
        layers: layers.value,
        changes: changes.value,
        bytes: base.value.layers,
        share: new Map([...mine.value.layers].map(([id, bytes]) => [id, bytes / total])),
        warnings: layersOfWarnings(base.value.warnings),
        zoom: zoom.value,
    });
});
const suggestionGroups = computed(() => {
    const groups = new Map<SuggestionKind, Suggestion[]>();
    for (const suggestion of suggestions.value) {
        if (!groups.has(suggestion.kind)) groups.set(suggestion.kind, []);
        groups.get(suggestion.kind)!.push(suggestion);
    }
    return [...groups].map(([kind, list]) => ({kind, ...suggestionKinds[kind], list, bytes: list.reduce((sum, item) => sum + (item.bytes ?? 0), 0)}))
        .sort((a, b) => b.bytes - a.bytes);
});
const openGroup = ref<string>();

// --- The table of layers -----------------------------------------------------------------------------------------

const filter = ref('');
const showAll = ref(false);
const rows = computed(() => {
    const word = filter.value.trim().toLowerCase();
    const largest = Math.max(1, ...layers.value.map(layer => base.value?.layers.get(layer.id) ?? 0));
    return layers.value
        .map(layer => ({
            layer,
            before: base.value?.layers.get(layer.id) ?? 0,
            after: mine.value?.layers.get(layer.id) ?? 0,
            largest,
            changed: !!overrides.value[layer.id],
            styled: Object.keys(layer.style).length > 0,
        }))
        .filter(row => (showAll.value || word || row.before > 0 || row.after > 0 || row.changed) && (!word || row.layer.id.toLowerCase().includes(word) || row.layer.sourceLayer?.toLowerCase().includes(word)))
        .sort((a, b) => b.before - a.before || b.after - a.after);
});
const hiddenRows = computed(() => layers.value.length - rows.value.length);
const placeholder = (layer: LayerInfo, key: 'minzoom' | 'simplify' | 'minSize') => {
    const fromStyle = layer.style[key];
    if (typeof fromStyle === 'number') return String(fromStyle);
    if (key === 'minzoom') return layer.minzoom !== undefined ? String(layer.minzoom) : '–';
    return layer.type === 'symbol' || layer.type === 'raster' || layer.type === 'background' ? '–' : String(firstViewDefault(layer.type, key));
};
const own = (id: string, key: ChangeKey) => changes.value[id]?.[key];

// --- Every place -------------------------------------------------------------------------------------------------

type PlaceResult = {id: string; before?: number; after?: number; error?: string};
const survey = ref<PlaceResult[]>([]);
const surveying = ref(false);
let surveyRequest = 0;
async function checkEveryPlace() {
    const request = ++surveyRequest;
    surveying.value = true;
    survey.value = places.map(place => ({id: place.id}));
    for (const [index, place] of places.entries()) {
        const options = {...viewOptions.value, center: place.center, zoom: place.zoom};
        try {
            const before = await render(options);
            if (request !== surveyRequest) return;
            const own = overrides.value;
            const after = Object.keys(own).length ? await render({...options, overrides: own}) : before;
            if (request !== surveyRequest) return;
            survey.value[index] = {id: place.id, before: before.gzip, after: after.gzip};
        } catch (error) {
            if (request !== surveyRequest) return;
            survey.value[index] = {id: place.id, error: error instanceof Error ? error.message : String(error)};
        }
    }
    surveying.value = false;
}
// The results are for the changes of their time: a new change or style clears them.
watch([overrides, styleInput, width, height, tileZoomOffset, scheme], () => { surveyRequest++; survey.value = []; surveying.value = false; }, {deep: true});
const largestSurvey = computed(() => Math.max(1, ...survey.value.map(row => row.before ?? 0)));

// --- The preview -------------------------------------------------------------------------------------------------

const mode = ref<'first' | 'map' | 'swipe'>('first');
const swipe = ref(50);
const stage = useTemplateRef<HTMLElement>('stage');
const scale = ref(1);
let resize: ResizeObserver | undefined;
const fit = () => {
    const box = stage.value?.parentElement?.getBoundingClientRect();
    if (!box) return;
    // Below the width "lg", the preview is as high as the scaled render, so only the width limits the scale.
    const wide = matchMedia('(min-width: 1024px)').matches;
    scale.value = Math.min(1, (box.width - 32) / width.value, wide ? (box.height - 32) / height.value : Infinity);
};
watch([width, height], fit);
// The document of the iframe: the first view in an element of the size of the render, as a page has it.
const frameDoc = computed(() => mine.value
    ? `<!doctype html><html><head><meta name="color-scheme" content="light dark"><style>html,body{margin:0;overflow:hidden}</style></head><body><div style="position:relative;width:${width.value}px;height:${height.value}px;overflow:hidden">${mine.value.html}</div></body></html>`
    : '');

// --- The code ----------------------------------------------------------------------------------------------------

const form = ref<'vue' | 'server' | 'style'>('vue');
const forms = [
    {id: 'vue', label: 'Vue ssr prop'},
    {id: 'server', label: 'renderFirstView'},
    {id: 'style', label: 'Style metadata'},
] as const;
const code = computed(() => {
    const options = {style: pasted.value ? 'https://example.com/your-style.json' : styleUrl.value, center: center.value, zoom: zoom.value, width: width.value, height: height.value, tileZoomOffset: tileZoomOffset.value, overrides: overrides.value};
    if (form.value === 'style') {
        const entries = Object.entries(overrides.value);
        if (!entries.length) return '// No changes yet. Each changed layer gets "map-jr:ssr" in its metadata.';
        return `// Add to the "metadata" of each layer of the style:\n${JSON.stringify(Object.fromEntries(entries.map(([id, change]) => [id, {metadata: {'map-jr:ssr': {...layers.value.find(layer => layer.id === id)?.style, ...change}}}])), null, 2)}`;
    }
    return codeOf(form.value, options);
});
const toast = useToast();
async function copy(text: string, what: string) {
    try {
        await navigator.clipboard.writeText(text);
        toast.add({title: `${what} copied`, icon: 'i-lucide-clipboard-check'});
    } catch {
        toast.add({title: 'The copy failed', description: 'Select the text and copy it.', color: 'error'});
    }
}
function downloadStyle() {
    if (!styleJson.value) return;
    const blob = new Blob([JSON.stringify(styleWithChanges(styleJson.value, overrides.value), null, 2)], {type: 'application/json'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'style.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
async function copyLink() {
    writeAddress();
    await copy(location.href, 'The link');
}

// --- The address -------------------------------------------------------------------------------------------------

async function pack(text: string): Promise<string> {
    const bytes = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpack(packed: string): Promise<string> {
    const bytes = Uint8Array.from(atob(packed.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0));
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    if (text.length > 200_000) throw new Error('the changes are too long');
    return text;
}
let addressTimer: ReturnType<typeof setTimeout> | undefined;
async function writeAddress() {
    clearTimeout(addressTimer);
    const params = new URLSearchParams();
    if (!pasted.value && styleUrl.value !== presetStyles[0]!.url) params.set('style', styleUrl.value);
    params.set('view', [zoom.value.toFixed(2), center.value[1].toFixed(5), center.value[0].toFixed(5)].join('/'));
    if (width.value !== 800 || height.value !== 500) params.set('size', `${width.value}x${height.value}`);
    if (tileZoomOffset.value) params.set('offset', String(tileZoomOffset.value));
    if (scheme.value === 'dark') params.set('scheme', 'dark');
    if (Object.keys(changes.value).length) params.set('changes', await pack(JSON.stringify(changes.value)));
    history.replaceState(history.state, '', '#' + params.toString().replace(/%2F/g, '/'));
}
watch([styleUrl, center, zoom, width, height, tileZoomOffset, scheme, changes], () => {
    clearTimeout(addressTimer);
    addressTimer = setTimeout(writeAddress, 600);
}, {deep: true});

async function readAddress() {
    const params = new URLSearchParams(location.hash.slice(1));
    const style = params.get('style');
    if (style && /^https?:\/\//i.test(style)) styleUrl.value = urlField.value = style.slice(0, 2000);
    const [z, lat, lng] = (params.get('view') ?? '').split('/').map(Number);
    if ([z, lat, lng].every(Number.isFinite) && z! >= 0 && z! <= 22 && Math.abs(lat!) <= 85) {
        goTo({center: [lng!, lat!], zoom: z!});
        placeId.value = places.find(place => place.zoom === z && Math.abs(place.center[0] - lng!) < 1e-4 && Math.abs(place.center[1] - lat!) < 1e-4)?.id ?? '';
    }
    const size = /^(\d{2,4})x(\d{2,4})$/.exec(params.get('size') ?? '');
    if (size) { width.value = Math.min(4096, Number(size[1])); height.value = Math.min(4096, Number(size[2])); }
    const offset = Number(params.get('offset'));
    if ([1, 2, 3].includes(offset)) tileZoomOffset.value = offset;
    if (params.get('scheme') === 'dark') scheme.value = 'dark';
    const packed = params.get('changes');
    if (packed) {
        try {
            const read = JSON.parse(await unpack(packed));
            const clean: Record<string, Change> = {};
            for (const [id, change] of Object.entries(read ?? {}).slice(0, 5000)) {
                const entry: Change = {};
                for (const key of changeKeys) {
                    const value = (change as Record<string, unknown>)?.[key];
                    if (key === 'hidden' ? typeof value === 'boolean' : typeof value === 'number' && Number.isFinite(value)) (entry as Record<string, unknown>)[key] = value;
                }
                if (Object.keys(entry).length) clean[id.slice(0, 200)] = entry;
            }
            changes.value = clean;
        } catch {
            toast.add({title: 'The changes in the address could not be read', color: 'error'});
        }
    }
}

const ready = ref(false);
onMounted(async () => {
    await readAddress();
    ready.value = true;
    loadStyle();
    resize = new ResizeObserver(fit);
    if (stage.value?.parentElement) resize.observe(stage.value.parentElement);
});
onBeforeUnmount(() => {
    resize?.disconnect();
    clearTimeout(timer);
    clearTimeout(settle);
    clearTimeout(addressTimer);
    renderRequest++;
    surveyRequest++;
});

const typeIcon: Record<string, string> = {
    fill: 'i-lucide-square', line: 'i-lucide-minus', symbol: 'i-lucide-type', circle: 'i-lucide-circle',
    'fill-extrusion': 'i-lucide-box', raster: 'i-lucide-image', hillshade: 'i-lucide-mountain', background: 'i-lucide-paint-bucket',
};
const changeLabel = (change: Change) => Object.entries(change).map(([key, value]) => key === 'hidden' ? (value ? 'hide' : 'show') : `${key} ${value}`).join(', ');
</script>

<template>
  <div class="grid grid-cols-1 lg:h-[calc(100dvh-var(--ui-header-height))] lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
    <!-- The controls -->
    <section class="flex min-h-0 min-w-0 flex-col border-muted lg:border-e lg:overflow-y-auto" aria-label="Settings">
      <header class="border-b border-muted px-4 py-3">
        <div class="flex items-center gap-2">
          <h1 class="me-auto font-display text-2xl text-highlighted">Tune the first view</h1>
          <UButton size="sm" icon="i-lucide-link" color="neutral" variant="outline" @click="copyLink">Copy link</UButton>
        </div>
        <p class="mt-1 text-sm text-muted">
          The server renders the first view of a map as SVG into the page, and the map replaces it a moment later.
          Leave out what the reader does not need in that moment, and copy the result to your map.
          <NuxtLink to="/guide/server-rendering#make-the-server-render-smaller" class="text-primary underline-offset-2 hover:underline">How it works</NuxtLink>
        </p>
      </header>

      <!-- The style -->
      <div class="space-y-2 border-b border-muted px-4 py-3">
        <label class="block text-xs font-medium uppercase tracking-wide text-dimmed" for="ssr-style">Style</label>
        <div class="flex flex-wrap gap-1.5">
          <UButton
            v-for="preset in presetStyles" :key="preset.url" size="xs" :variant="!pasted && styleUrl === preset.url ? 'solid' : 'outline'" color="neutral"
            @click="useUrl(preset.url)"
          >
            {{ preset.label }}
          </UButton>
        </div>
        <form class="flex gap-2" @submit.prevent="useUrl(urlField)">
          <UInput id="ssr-style" v-model="urlField" class="flex-1" size="sm" placeholder="https://example.com/style.json" aria-label="The URL of the style" />
          <UButton size="sm" type="submit" color="neutral" variant="outline">Load</UButton>
          <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-clipboard-paste" @click="pasting = !pasting">JSON</UButton>
        </form>
        <div v-if="pasting" class="space-y-2">
          <textarea v-model="pasteText" rows="6" class="w-full rounded-sm border border-accented bg-default p-2 font-mono text-xs" placeholder="Paste the JSON of a style. The page keeps it in this tab only, not in the link." aria-label="The JSON of the style" />
          <UButton size="xs" @click="usePasted">Use this style</UButton>
        </div>
        <p v-if="pasted" class="text-xs text-muted">The pasted style is in use. The link does not keep it.</p>
        <p v-if="styleError" class="text-sm text-error" role="status">{{ styleError }}</p>
      </div>

      <!-- The place and the zoom -->
      <div class="space-y-3 border-b border-muted px-4 py-3">
        <div class="text-xs font-medium uppercase tracking-wide text-dimmed">Place</div>
        <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          <button
            v-for="place in places" :key="place.id" type="button"
            class="rounded-sm border px-2 py-1.5 text-start text-sm transition-colors"
            :class="placeId === place.id ? 'border-primary bg-primary/10 text-highlighted' : 'border-muted hover:border-accented'"
            :aria-pressed="placeId === place.id"
            @click="goTo(place, place.id)"
          >
            <span class="block font-medium leading-tight">{{ place.kind }}</span>
            <span class="block text-xs text-muted">{{ place.label }} · z{{ place.zoom }}</span>
          </button>
        </div>
        <div>
          <div class="mb-1 flex items-baseline justify-between text-sm">
            <label for="ssr-zoom" class="text-xs font-medium uppercase tracking-wide text-dimmed">Zoom</label>
            <span class="figure-text text-highlighted">{{ zoom.toFixed(1) }}</span>
          </div>
          <input
            id="ssr-zoom" type="range" min="0" max="18" step="0.1" :value="zoom" class="w-full accent-[var(--ui-primary)]"
            @change="goTo({zoom: Number(($event.target as HTMLInputElement).value)})"
          >
          <div class="mt-1 flex justify-between gap-1">
            <button
              v-for="stepItem in zoomSteps" :key="stepItem.zoom" type="button" class="rounded-sm px-1.5 py-0.5 text-xs text-muted hover:bg-elevated hover:text-highlighted"
              @click="goTo({zoom: stepItem.zoom})"
            >
              {{ stepItem.label }} <span class="text-dimmed">{{ stepItem.zoom }}</span>
            </button>
          </div>
        </div>
        <p class="text-xs text-muted">Move the map in the preview to render any other view.</p>
      </div>

      <!-- The size and the render options -->
      <div class="grid grid-cols-2 gap-3 border-b border-muted px-4 py-3 text-sm sm:grid-cols-4">
        <label class="space-y-1">
          <span class="block text-xs font-medium uppercase tracking-wide text-dimmed">Width</span>
          <input v-model.number.lazy="width" type="number" min="100" max="4096" step="10" class="w-full rounded-sm border border-accented bg-default px-2 py-1">
        </label>
        <label class="space-y-1">
          <span class="block text-xs font-medium uppercase tracking-wide text-dimmed">Height</span>
          <input v-model.number.lazy="height" type="number" min="100" max="4096" step="10" class="w-full rounded-sm border border-accented bg-default px-2 py-1">
        </label>
        <label class="space-y-1" title="tileZoomOffset: build the render from vector tiles of lower zoom levels">
          <span class="block text-xs font-medium uppercase tracking-wide text-dimmed">Tile offset</span>
          <select v-model.number="tileZoomOffset" class="w-full rounded-sm border border-accented bg-default px-2 py-1">
            <option :value="0">0</option><option :value="1">1</option><option :value="2">2</option><option :value="3">3</option>
          </select>
        </label>
        <label class="space-y-1">
          <span class="block text-xs font-medium uppercase tracking-wide text-dimmed">Scheme</span>
          <select v-model="scheme" class="w-full rounded-sm border border-accented bg-default px-2 py-1">
            <option value="light">Light</option><option value="dark">Dark</option>
          </select>
        </label>
      </div>

      <!-- The suggestions -->
      <div class="border-b border-muted px-4 py-3">
        <div class="mb-2 flex items-center gap-2">
          <h2 class="me-auto text-xs font-medium uppercase tracking-wide text-dimmed">Suggested for this style</h2>
          <UButton v-if="suggestions.length" size="xs" icon="i-lucide-wand-sparkles" @click="apply(suggestions)">Apply all</UButton>
        </div>
        <p v-if="!base" class="text-sm text-muted">The suggestions follow the first render.</p>
        <p v-else-if="!suggestions.length" class="text-sm text-muted">
          Nothing to suggest for this view. {{ layers.some(layer => Object.keys(layer.style).length) ? 'The style already sets map-jr:ssr for its detailed layers.' : '' }}
        </p>
        <ul v-else class="divide-y divide-muted rounded-sm border border-muted">
          <li v-for="group in suggestionGroups" :key="group.kind">
            <div class="flex items-center gap-2 px-3 py-2">
              <button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-start" :aria-expanded="openGroup === group.kind" @click="openGroup = openGroup === group.kind ? undefined : group.kind">
                <UIcon :name="openGroup === group.kind ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'" class="size-4 shrink-0 text-dimmed" />
                <span class="min-w-0">
                  <span class="block text-sm font-medium text-highlighted">{{ group.label }} <span class="font-normal text-muted">({{ group.list.length }})</span></span>
                  <span class="block text-xs text-muted">{{ group.reason }}</span>
                </span>
              </button>
              <span v-if="group.bytes" class="figure-text shrink-0 text-xs text-success">−{{ formatBytes(group.bytes) }} raw</span>
              <UButton size="xs" color="neutral" variant="outline" @click="apply(group.list)">Apply</UButton>
            </div>
            <ul v-if="openGroup === group.kind" class="space-y-1 px-9 pb-2">
              <li v-for="item in group.list" :key="item.layer" class="flex items-center gap-2 text-xs">
                <code class="min-w-0 flex-1 truncate">{{ item.layer }}</code>
                <span class="text-muted">{{ changeLabel(item.change) }}</span>
                <span v-if="item.bytes" class="figure-text text-dimmed">{{ formatBytes(item.bytes) }}</span>
                <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-plus" :aria-label="`Apply to ${item.layer}`" @click="apply([item])" />
              </li>
            </ul>
          </li>
        </ul>
      </div>

      <!-- The layers -->
      <div class="px-4 py-3">
        <div class="mb-2 flex items-center gap-2">
          <h2 class="me-auto text-xs font-medium uppercase tracking-wide text-dimmed">Layers in this view</h2>
          <UButton v-if="changedCount" size="xs" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" @click="changes = {}">Reset all</UButton>
        </div>
        <UInput v-model="filter" size="sm" icon="i-lucide-search" placeholder="Filter by layer or source layer" class="mb-2 w-full" aria-label="Filter the layers" />
        <div class="overflow-x-auto">
          <table class="w-full table-fixed text-sm">
            <colgroup><col><col class="w-16"><col class="w-9"><col class="w-14"><col class="w-14"><col class="w-14"><col class="w-7"></colgroup>
            <thead>
              <tr class="text-start text-xs text-dimmed">
                <th class="py-1 text-start font-medium">Layer</th>
                <th class="py-1 text-end font-medium" title="Bytes of the layer in the HTML of this view, before and after your changes">Bytes</th>
                <th class="px-1 py-1 font-medium" title="hidden">Hide</th>
                <th class="px-1 py-1 font-medium" title="minzoom in the first view">Min z</th>
                <th class="px-1 py-1 font-medium" title="simplify: drop vertices closer than this many pixels">Simp.</th>
                <th class="px-1 py-1 font-medium" title="minSize: drop features smaller than this many pixels">Size</th>
                <th class="sr-only">Reset</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.layer.id" class="border-t border-muted align-middle" :class="effective(row.layer, changes, 'hidden') ? 'opacity-60' : ''">
                <td class="py-1.5 pe-2">
                  <div class="flex items-center gap-1.5">
                    <UIcon :name="typeIcon[row.layer.type] ?? 'i-lucide-layers'" class="size-3.5 shrink-0 text-dimmed" :title="row.layer.type" />
                    <code class="min-w-0 break-all bg-transparent p-0 text-xs" :title="row.layer.id">{{ row.layer.id }}</code>
                    <UIcon v-if="row.styled" name="i-lucide-file-cog" class="size-3.5 shrink-0 text-dimmed" :title="`The style sets map-jr:ssr ${JSON.stringify(row.layer.style)}`" />
                    <span v-if="row.changed" class="size-1.5 shrink-0 rounded-full bg-primary" title="Changed" />
                  </div>
                  <div class="mt-1 h-1 w-full rounded-full bg-elevated" aria-hidden="true">
                    <div class="relative h-1 rounded-full bg-accented" :style="{width: (row.before / row.largest * 100) + '%'}">
                      <div class="absolute inset-y-0 start-0 rounded-full bg-primary" :style="{width: row.before ? Math.min(100, row.after / row.before * 100) + '%' : '0'}" />
                    </div>
                  </div>
                </td>
                <td class="figure-text whitespace-nowrap py-1.5 text-end text-xs">
                  <template v-if="row.before !== row.after"><span class="text-dimmed line-through">{{ formatBytes(row.before) }}</span><br></template>
                  {{ formatBytes(row.after) }}
                </td>
                <td class="px-1 text-center">
                  <input
                    type="checkbox" class="accent-[var(--ui-primary)]" :checked="!!effective(row.layer, changes, 'hidden')" :aria-label="`Hide ${row.layer.id}`"
                    @change="setChange(row.layer.id, 'hidden', ($event.target as HTMLInputElement).checked)"
                  >
                </td>
                <td v-for="key in (['minzoom', 'simplify', 'minSize'] as const)" :key="key" class="px-1">
                  <input
                    type="number" min="0" max="24" step="0.5" :value="own(row.layer.id, key) ?? ''" :placeholder="placeholder(row.layer, key)"
                    class="w-full rounded-sm border border-muted bg-default px-1 py-0.5 text-xs placeholder:text-dimmed" :class="own(row.layer.id, key) !== undefined ? 'border-primary' : ''"
                    :aria-label="`${key} of ${row.layer.id}`"
                    @change="setChange(row.layer.id, key, numberOf($event))"
                  >
                </td>
                <td class="ps-1">
                  <UButton v-if="changes[row.layer.id]" size="xs" color="neutral" variant="ghost" icon="i-lucide-x" :aria-label="`Reset ${row.layer.id}`" @click="resetLayer(row.layer.id)" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button v-if="hiddenRows && !filter" type="button" class="mt-2 text-xs text-primary hover:underline" @click="showAll = !showAll">
          {{ showAll ? 'Show only the layers that draw in this view' : `Show ${hiddenRows} more layers that draw nothing in this view` }}
        </button>
        <p class="mt-2 text-xs text-dimmed">An empty field uses the value of the style, or the default of the first view that it shows in gray. <UIcon name="i-lucide-file-cog" class="size-3 align-[-2px]" /> marks a layer whose style sets <code>map-jr:ssr</code>.</p>
      </div>
    </section>

    <!-- The preview, the size and the code -->
    <section class="order-first flex min-h-0 min-w-0 flex-col lg:order-none lg:overflow-y-auto" aria-label="Preview and code">
      <!-- The size -->
      <div class="grid grid-cols-2 gap-px border-b border-muted bg-[var(--ui-border-muted)] sm:grid-cols-4" aria-live="polite">
        <div class="bg-default px-4 py-3">
          <div class="text-xs text-dimmed">Style as it is</div>
          <div class="figure-text text-lg text-muted">{{ base ? formatBytes(base.gzip) : '…' }}</div>
          <div class="text-xs text-dimmed">gzip · {{ base ? formatBytes(base.bytes) : '…' }} raw</div>
        </div>
        <div class="bg-default px-4 py-3">
          <div class="text-xs text-dimmed">With your changes</div>
          <div class="figure-text text-lg text-highlighted">{{ mine ? formatBytes(mine.gzip) : '…' }}</div>
          <div class="text-xs text-dimmed">gzip · {{ mine ? formatBytes(mine.bytes) : '…' }} raw</div>
        </div>
        <div class="bg-default px-4 py-3">
          <div class="text-xs text-dimmed">Saved</div>
          <div class="figure-text text-lg" :class="saved > 0 ? 'text-success' : 'text-muted'">{{ base && mine ? Math.round(saved * 100) + '%' : '…' }}</div>
          <div class="text-xs text-dimmed">{{ changedCount }} layers changed</div>
        </div>
        <div class="bg-default px-4 py-3">
          <div class="text-xs text-dimmed">Render</div>
          <div class="figure-text text-lg text-muted">{{ mine ? Math.round(mine.ms) + ' ms' : '…' }}</div>
          <div class="text-xs text-dimmed">{{ mine ? mine.tiles + ' tiles' : '' }} · in this browser</div>
        </div>
      </div>

      <!-- The preview -->
      <div class="flex items-center gap-2 border-b border-muted px-4 py-2">
        <div class="flex rounded-sm border border-muted p-0.5" role="group" aria-label="What the preview shows">
          <button
            v-for="choice in ([['first', 'First view'], ['map', 'Map'], ['swipe', 'Compare']] as const)" :key="choice[0]" type="button"
            class="rounded-sm px-2.5 py-1 text-sm" :class="mode === choice[0] ? 'bg-elevated text-highlighted' : 'text-muted hover:text-highlighted'"
            :aria-pressed="mode === choice[0]" @click="mode = choice[0]"
          >
            {{ choice[1] }}
          </button>
        </div>
        <input v-if="mode === 'swipe'" v-model.number="swipe" type="range" min="0" max="100" class="w-32 accent-[var(--ui-primary)]" aria-label="The border between the first view and the map">
        <span class="ms-auto flex items-center gap-1.5 text-xs text-muted">
          <UIcon v-if="rendering" name="i-lucide-loader-circle" class="size-3.5 animate-spin" />
          {{ rendering ? 'Rendering' : `${width} × ${height}` }}<template v-if="scale < 1"> · shown at {{ Math.round(scale * 100) }}%</template>
        </span>
      </div>
      <p v-if="renderError" class="border-b border-muted px-4 py-2 text-sm text-error" role="status">{{ renderError }}</p>
      <div class="relative flex flex-1 items-center justify-center overflow-hidden bg-[repeating-conic-gradient(var(--ui-bg-muted)_0_25%,var(--ui-bg)_0_50%)] bg-[length:16px_16px] p-4 lg:min-h-[28rem]">
        <div
          ref="stage" class="relative shrink-0 overflow-hidden shadow-lg ring-1 ring-[var(--ui-border-accented)]"
          :style="{width: width + 'px', height: height + 'px', transform: `scale(${scale})`, margin: `${-(height * (1 - scale)) / 2}px ${-(width * (1 - scale)) / 2}px`}"
        >
          <ClientOnly>
            <MapJr
              v-if="ready && styleJson" :map-style="styleInput" :view="mapView" :color-scheme="scheme"
              class="absolute inset-0" @update:view="onMapView"
            />
          </ClientOnly>
          <iframe
            v-if="frameDoc && mode !== 'map'" :srcdoc="frameDoc" sandbox="" title="The first view, as the server renders it" tabindex="-1"
            class="pointer-events-none absolute inset-0 size-full border-0 transition-opacity duration-150"
            :class="moving ? 'opacity-0' : 'opacity-100'"
            :style="mode === 'swipe' ? {clipPath: `inset(0 ${100 - swipe}% 0 0)`} : undefined"
          />
          <div v-if="mode === 'swipe'" class="pointer-events-none absolute inset-y-0 w-0.5 bg-primary" :style="{left: swipe + '%'}" aria-hidden="true" />
          <span v-if="mode === 'swipe'" class="pointer-events-none absolute start-2 top-2 rounded-sm bg-default/90 px-1.5 py-0.5 text-xs">First view</span>
          <span v-if="mode === 'swipe'" class="pointer-events-none absolute end-2 top-2 rounded-sm bg-default/90 px-1.5 py-0.5 text-xs">Map</span>
        </div>
      </div>
      <details v-if="ownWarnings.length" class="border-t border-muted px-4 py-2 text-sm">
        <summary class="cursor-pointer text-warning">{{ ownWarnings.length }} warnings of the render</summary>
        <ul class="mt-2 space-y-1 font-mono text-xs text-muted">
          <li v-for="warning in ownWarnings" :key="warning">{{ warning.replace(/^\[map-jr-gl\] /, '') }}</li>
        </ul>
      </details>

      <!-- Every place -->
      <div class="border-t border-muted px-4 py-3">
        <div class="mb-2 flex items-center gap-2">
          <h2 class="me-auto text-xs font-medium uppercase tracking-wide text-dimmed">Every place</h2>
          <UButton size="xs" color="neutral" variant="outline" icon="i-lucide-gauge" :loading="surveying" :disabled="!styleJson" @click="checkEveryPlace">
            {{ survey.length ? 'Check again' : 'Check every place' }}
          </UButton>
        </div>
        <p v-if="!survey.length" class="text-sm text-muted">Renders the style at each place with and without your changes, to find the views where the first view is largest.</p>
        <table v-else class="w-full text-sm">
          <tbody>
            <tr v-for="(row, index) in survey" :key="row.id" class="cursor-pointer border-t border-muted first:border-t-0 hover:bg-elevated" @click="goTo(places[index]!, row.id)">
              <td class="py-1.5 pe-2">
                <span class="font-medium">{{ places[index]!.kind }}</span>
                <span class="text-xs text-muted"> · {{ places[index]!.label }} · z{{ places[index]!.zoom }}</span>
              </td>
              <td class="w-1/3 py-1.5">
                <div v-if="row.before !== undefined" class="h-1.5 rounded-full bg-elevated">
                  <div class="relative h-1.5 rounded-full bg-accented" :style="{width: row.before / largestSurvey * 100 + '%'}">
                    <div class="absolute inset-y-0 start-0 rounded-full bg-primary" :style="{width: (row.after ?? 0) / row.before * 100 + '%'}" />
                  </div>
                </div>
              </td>
              <td class="figure-text whitespace-nowrap py-1.5 ps-2 text-end text-xs">
                <span v-if="row.error" class="text-error" :title="row.error">failed</span>
                <template v-else-if="row.before !== undefined">
                  <span class="text-dimmed">{{ formatBytes(row.before) }} →</span> {{ formatBytes(row.after!) }}
                </template>
                <UIcon v-else name="i-lucide-loader-circle" class="size-3.5 animate-spin text-dimmed" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- The code -->
      <div class="border-t border-muted px-4 py-3">
        <div class="mb-2 flex flex-wrap items-center gap-2">
          <h2 class="me-auto text-xs font-medium uppercase tracking-wide text-dimmed">Copy to your map</h2>
          <div class="flex rounded-sm border border-muted p-0.5" role="group" aria-label="The form of the code">
            <button
              v-for="choice in forms" :key="choice.id" type="button" class="rounded-sm px-2.5 py-1 text-sm"
              :class="form === choice.id ? 'bg-elevated text-highlighted' : 'text-muted hover:text-highlighted'" :aria-pressed="form === choice.id"
              @click="form = choice.id"
            >
              {{ choice.label }}
            </button>
          </div>
        </div>
        <div class="relative">
          <pre class="max-h-96 overflow-auto rounded-sm border border-muted bg-elevated p-3 text-xs"><code>{{ code }}</code></pre>
          <div class="absolute end-2 top-2 flex gap-1">
            <UButton v-if="form === 'style'" size="xs" color="neutral" variant="outline" icon="i-lucide-download" :disabled="!styleJson" @click="downloadStyle">Style with changes</UButton>
            <UButton size="xs" icon="i-lucide-copy" @click="copy(code, 'The code')">Copy</UButton>
          </div>
        </div>
        <p class="mt-2 text-xs text-muted">
          <template v-if="form === 'vue'">The <code>ssr</code> prop of <code>MapJr</code> from <code>@map-jr/map-jr-gl/vue</code>. In Nuxt, the module of <code>@map-jr/map-jr-gl/nuxt</code> imports the component for you.</template>
          <template v-else-if="form === 'server'"><code>renderFirstView</code> from <code>@map-jr/map-jr-gl/server</code>. Put <code>html</code> into the element of the map, before the page script runs.</template>
          <template v-else>For a style that you write: <code>map-jr:ssr</code> in the metadata of a layer has the same effect as <code>overrides</code>, and MapLibre GL JS ignores it.</template>
        </p>
      </div>
    </section>
  </div>
</template>
