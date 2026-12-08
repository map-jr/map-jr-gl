<!--
  /ssr: the visitor tunes the server render (the first view) of a style. The page renders the first view in the
  browser with `renderFirstView` of `@map-jr/map-jr-gl/server`, shows it over the live map of the same view, and gives
  its size after gzip, for the style as it is and with the changes of the visitor. The logic is in utils/ssr-tune.ts.

  The main column has the style, the place, the zoom and the preview. The side panel has the changes, from the simple to
  the detailed: the suggestions, a level of detail for all fill and line layers (with the size of each level in this
  view), the layers one by one, a check of every place, and the settings of the render. A bar at the bottom opens the
  code to copy (the `ssr` prop of the Vue component, the options of `renderFirstView`, or `map-jr:ssr` of the style).

  The preview is a sandboxed iframe without scripts, because the HTML comes from a style that anyone can name in the
  address. The address keeps the style URL, the view, the size, the level of detail and the changes.
-->
<script setup lang="ts">
import type {DropdownMenuItem} from '@nuxt/ui';
import {
    bytesByLayer, changeKeys, codeOf, detailLevels, effective, firstViewDefault, formatBytes, gzipBytes, layersOf,
    layerDefaults, layersOfWarnings, overridesOf, places, presetStyles, styleWithChanges, suggest, suggestedLevel, suggestedOffset, suggestedPrecision, suggestionKinds, tileOffsets, precisionSteps, precisionOf,
    withDetail, zoomSteps, ignoring, ssrWithChange, linkedImages, keysOf, type Change, type ChangeKey, type DetailLevel, type LayerInfo, type Suggestion, type SuggestionKind,
} from '~/utils/ssr-tune';

useSeoMeta({title: 'Tune the first view', description: 'Tune the server render of a style: preview the first view, measure its size at many places and zooms, and copy the overrides to your map.'});

const toast = useToast();

// --- The style ---------------------------------------------------------------------------------------------------

const styleUrl = ref(presetStyles[0]!.url);
// A style that the visitor pastes as JSON. It takes the place of the URL and is not kept in the address.
const pasted = shallowRef<unknown>();
const styleJson = shallowRef<unknown>();
const styleError = ref('');
const styleDialog = ref(false);
const urlField = ref('');
const pasteText = ref('');
const allLayers = computed<LayerInfo[]>(() => layersOf(styleJson.value));
// The layers whose `map-jr:ssr` in the style the page ignores. Their changes undo each key of it (see `withoutStyle`).
const ignored = shallowRef<ReadonlySet<string>>(new Set());
const layers = computed<LayerInfo[]>(() => ignoring(allLayers.value, ignored.value));
const styledIds = computed(() => allLayers.value.filter(layer => Object.keys(layer.style).length).map(layer => layer.id));
const ignoresAll = computed(() => styledIds.value.length > 0 && styledIds.value.every(id => ignored.value.has(id)));
function ignore(ids: string[], on: boolean) {
    const next = new Set(ignored.value);
    for (const id of ids) if (on) next.add(id); else next.delete(id);
    ignored.value = next;
}
const styleInput = computed<unknown>(() => pasted.value ?? styleUrl.value);
const styleName = computed(() => {
    if (pasted.value) {
        const name = (pasted.value as {name?: unknown}).name;
        return typeof name === 'string' && name ? name.slice(0, 40) : 'Pasted style';
    }
    const preset = presetStyles.find(item => item.url === styleUrl.value);
    if (preset) return preset.label;
    try { return new URL(styleUrl.value).hostname; } catch { return 'Your style'; }
});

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
        // A render of the style before stops, and the error of the style is the one message.
        renderRequest++;
        renderError.value = '';
        styleJson.value = undefined;
        styleError.value = `The style could not be loaded (${error instanceof Error ? error.message : error}). Check the URL, and that its host allows requests from other sites (CORS).`;
    }
}
function useUrl(url: string) {
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed)) { styleError.value = 'Enter the URL of a style that starts with https:// or http://.'; return false; }
    if (!pasted.value && trimmed === styleUrl.value) return true;
    pasted.value = undefined;
    styleUrl.value = trimmed;
    changes.value = {};
    ignored.value = new Set();
    return true;
}
function submitStyle() {
    styleError.value = '';
    if (pasteText.value.trim()) {
        try {
            const json = JSON.parse(pasteText.value);
            if (!Array.isArray(json?.layers)) throw new Error('it has no "layers"');
            pasted.value = json;
            changes.value = {};
            ignored.value = new Set();
            styleDialog.value = false;
        } catch (error) {
            styleError.value = `The JSON is not a style (${error instanceof Error ? error.message : error}).`;
        }
        return;
    }
    if (useUrl(urlField.value)) styleDialog.value = false;
}
const styleMenu = computed<DropdownMenuItem[][]>(() => [
    [{type: 'label', label: 'Styles'}, ...presetStyles.map(preset => ({
        label: preset.label,
        icon: !pasted.value && styleUrl.value === preset.url ? 'i-lucide-check' : undefined,
        onSelect: () => { useUrl(preset.url); },
    }))],
    [{label: 'Your style…', icon: 'i-lucide-file-json', onSelect: () => { urlField.value = presetStyles.some(item => item.url === styleUrl.value) ? '' : styleUrl.value; styleError.value = ''; styleDialog.value = true; }}],
]);

// --- The view ----------------------------------------------------------------------------------------------------

const placeId = ref(places[0]!.id);
const center = ref<[number, number]>([...places[0]!.center]);
const zoom = ref(places[0]!.zoom);
// The live map starts at `mapView`, and the render follows the map when it stops moving. `mapView` follows the view
// that the map reports, so that a map that is made again (after a style that failed) starts where the render is.
let settle: ReturnType<typeof setTimeout> | undefined;
const mapView = ref({center: [...places[0]!.center] as [number, number], zoom: places[0]!.zoom, bearing: 0, pitch: 0});
const moving = ref(false);
const liveMap = useTemplateRef<{state?: unknown; moveTo: (view: typeof mapView.value) => void}>('liveMap');

function goTo(next: {center?: readonly number[]; zoom?: number}, id?: string) {
    // A place or a zoom chosen right after a drag wins over the drag.
    clearTimeout(settle);
    moving.value = false;
    if (id !== undefined) placeId.value = id;
    if (next.center) center.value = [wrapLng(next.center[0]!), Math.max(-85, Math.min(85, next.center[1]!))];
    if (next.zoom !== undefined) zoom.value = Math.min(18, Math.max(0, Math.round(next.zoom * 10) / 10));
    const view = {center: [...center.value] as [number, number], zoom: zoom.value, bearing: 0, pitch: 0};
    // The map does not apply a `view` that it reported before, such as a place that it showed before the visitor moved
    // it (#3607), so the page moves a map that has started itself, and `onMapView` then sets `mapView`.
    // (`state` is there once the map has started.)
    if (liveMap.value?.state) liveMap.value.moveTo(view); else mapView.value = view;
}
// A change of the zoom keeps the place only while the view is near it.
function zoomTo(next: number) {
    goTo({zoom: next});
    const place = places.find(item => item.id === placeId.value);
    if (place && Math.abs(place.zoom - zoom.value) > 0.5) placeId.value = '';
}
const zoomMenu = computed<DropdownMenuItem[]>(() => zoomSteps.map(step => ({label: `${step.label} · z${step.zoom}`, onSelect: () => zoomTo(step.zoom)})));

// The render takes the longitude in -180 to 180: a longitude far outside, from a link, would make it work for ever.
function wrapLng(lng: number) {
    return Number.isFinite(lng) ? ((lng + 180) % 360 + 360) % 360 - 180 : 0;
}
function onMapView(view: {center: [number, number]; zoom: number; bearing: number; pitch: number}) {
    const same = () => Math.abs(view.zoom - zoom.value) < 1e-3 && Math.abs(view.center[0] - center.value[0]) < 1e-6 && Math.abs(view.center[1] - center.value[1]) < 1e-6;
    const keep = () => { mapView.value = {center: [...view.center], zoom: view.zoom, bearing: view.bearing, pitch: view.pitch}; };
    if (same()) { clearTimeout(settle); moving.value = false; keep(); return; }
    moving.value = true;
    clearTimeout(settle);
    settle = setTimeout(() => {
        // A view that the render already has needs no render, so the first view shows again at once.
        if (same()) { moving.value = false; keep(); return; }
        center.value = [wrapLng(view.center[0]), view.center[1]];
        zoom.value = Math.min(18, Math.max(0, view.zoom));
        keep();
        const place = places.find(item => item.id === placeId.value);
        if (place && (Math.abs(place.zoom - view.zoom) > 0.5 || Math.hypot(place.center[0] - view.center[0], place.center[1] - view.center[1]) > 360 / 2 ** view.zoom)) placeId.value = '';
    }, 500);
}

// --- The settings of the render ----------------------------------------------------------------------------------

const width = ref(800);
const height = ref(500);
const tileZoomOffset = ref(0);
// The step in pixels of the render to which the points of fills and lines are rounded (`precision`; 1 is the default of a
// first view).
const precision = ref(1);
// The first view without the 3D terrain of the style (`terrain: null`), while the map keeps it.
const flat = ref(false);
// The first view with its raster tiles, the images of `image` sources and the icon sheet embedded (`inlineImages`).
const embed = ref(false);
const hasTerrain = computed(() => {
    const terrain = (styleJson.value as {terrain?: {exaggeration?: unknown}} | undefined)?.terrain;
    return !!terrain && typeof terrain === 'object' && (terrain.exaggeration === undefined || Number(terrain.exaggeration) > 0);
});
const scheme = ref<'light' | 'dark'>('light');
const sizes = [
    {label: 'Desktop', icon: 'i-lucide-monitor', width: 800, height: 500},
    {label: 'Wide', icon: 'i-lucide-rectangle-horizontal', width: 1200, height: 600},
    {label: 'Phone', icon: 'i-lucide-smartphone', width: 390, height: 400},
];
// A size that is not a number, or out of the range of the render, goes back into the range.
watch([width, height], ([w, h]) => {
    const clamp = (value: number) => Number.isFinite(value) ? Math.min(4096, Math.max(100, Math.round(value))) : 500;
    if (clamp(w) !== w) width.value = clamp(w);
    if (clamp(h) !== h) height.value = clamp(h);
});

// --- The changes -------------------------------------------------------------------------------------------------

const detail = ref<DetailLevel>('style');
const changes = ref<Record<string, Change>>({});
// The changes of the level of detail and of the visitor together, and the overrides that differ from the style.
const merged = computed(() => withDetail(layers.value, changes.value, detail.value));
// The values of a layer without `map-jr:ssr`, which a layer that the page ignores goes back to, at a precision of the page.
const defaultsAt = (step: number) => layerDefaults(styleJson.value, step);
const overrides = computed(() => overridesOf(layers.value, merged.value, defaultsAt(precision.value)));
const changedCount = computed(() => Object.keys(overrides.value).length);
const anyChange = computed(() => changedCount.value > 0 || tileZoomOffset.value > 0 || precision.value !== 1 || flat.value || embed.value || ignored.value.size > 0);
// The changes of the visitor alone, without those that undo `map-jr:ssr` of the style.
const ownOverrides = computed(() => ignored.value.size ? overridesOf(layers.value.map(layer => layer.ignored ? {...layer, ignored: undefined} : layer), merged.value) : overrides.value);
const changeSummary = computed(() => {
    const parts: string[] = [];
    const own = Object.keys(ownOverrides.value).length;
    if (ignoresAll.value) parts.push('map-jr:ssr ignored');
    else if (ignored.value.size) parts.push(`map-jr:ssr ignored on ${ignored.value.size}`);
    if (own > 0) parts.push(`${own} ${own === 1 ? 'layer' : 'layers'}`);
    if (tileZoomOffset.value) parts.push(`tile zoom −${tileZoomOffset.value}`);
    if (precision.value !== 1) parts.push(`precision ${precision.value} px`);
    if (flat.value) parts.push('flat');
    if (embed.value) parts.push('images embedded');
    return parts.length === 1 && own > 0 ? `${parts[0]} changed` : parts.join(' · ') || 'No changes yet';
});

function setChange(id: string, key: ChangeKey, value: Change[ChangeKey] | undefined) {
    const next = {...changes.value[id]};
    if (value === undefined || (typeof value === 'number' && !Number.isFinite(value)) || (key === 'precision' && typeof value === 'number' && (value < 0.01 || value > 10))) delete next[key];
    else (next as Record<string, unknown>)[key] = value;
    const all = {...changes.value};
    if (Object.keys(next).length) all[id] = next; else delete all[id];
    changes.value = all;
}
// A layer that returns to how the style has it keeps no change, so that it does not count as one.
function toggleHidden(layer: LayerInfo) {
    const next = !effective(layer, merged.value, 'hidden');
    setChange(layer.id, 'hidden', next === !!layer.style.hidden ? undefined : next);
}
function resetLayer(id: string) {
    ignore([id], false);
    const all = {...changes.value};
    delete all[id];
    changes.value = all;
}
function resetAll() {
    changes.value = {};
    ignored.value = new Set();
    detail.value = 'style';
    tileZoomOffset.value = 0;
    precision.value = 1;
    flat.value = false;
    embed.value = false;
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

// `requests` counts the requests of the server for the render (the style, the TileJSON, the tiles and the sprite).
type Render = {html: string; bytes: number; gzip: number; layers: Map<string, number>; links: string[]; requests: number; ms: number; warnings: string[]};
const base = shallowRef<Render>();
const mine = shallowRef<Render>();
const rendering = ref(false);
const renderError = ref('');

let server: typeof import('@map-jr/map-jr-gl/server') | undefined;
// One render at a time: the page reads the warnings of a render from the console while it runs.
let queue: Promise<unknown> = Promise.resolve();
type RenderInput = {style: unknown; center: [number, number]; zoom: number; width: number; height: number; tileZoomOffset: number; precision: number; scheme: 'light' | 'dark'; flat?: boolean; embed?: boolean; overrides?: Record<string, Change>};
function render(options: RenderInput): Promise<Render> {
    const run = async () => {
        server ??= await import('@map-jr/map-jr-gl/server');
        const warnings: string[] = [];
        const warn = console.warn;
        console.warn = (...parts: unknown[]) => {
            const text = parts.map(String).join(' ');
            if (text.startsWith('[map-jr-gl]')) warnings.push(text); else warn.apply(console, parts);
        };
        const start = performance.now();
        let requests = 0;
        const counted: typeof fetch = (input, init) => { requests++; return fetch(input, init); };
        try {
            const result = await server.renderFirstView({
                style: options.style, center: options.center, zoom: options.zoom, width: options.width, height: options.height,
                colorScheme: options.scheme, tileZoomOffset: options.tileZoomOffset,
                // The option `precision` takes the place of `precision` in `map-jr:ssr` of the style and of its layers, so the page
                // passes it only when it is not the default, and the step 1 leaves the style and the layers to set theirs.
                ...options.precision !== 1 ? {precision: options.precision} : {}, overrides: options.overrides, fetch: counted,
                ...options.flat ? {terrain: null} : {},
                ...options.embed ? {inlineImages: true} : {},
                // As the `ssr` prop of the Vue component renders it: the attribution in the look of the map, folded to a button up to
                // 640 pixels, as the map folds it.
                controls: [],
            });
            const ms = performance.now() - start;
            return {html: result.html, bytes: new Blob([result.html]).size, gzip: await gzipBytes(result.html), layers: bytesByLayer(result.html).layers, links: linkedImages(result.html), requests, ms, warnings};
        } finally {
            console.warn = warn;
        }
    };
    const next = queue.then(run, run);
    queue = next.catch(() => undefined);
    return next;
}
const viewOptions = (): RenderInput => ({
    style: styleInput.value, center: center.value, zoom: zoom.value, width: width.value, height: height.value,
    tileZoomOffset: tileZoomOffset.value, precision: precision.value, scheme: scheme.value, flat: flat.value, embed: embed.value,
});
// Whether the settings of the render are those of the style as it is (the render of `base`).
const plain = (options: RenderInput) => !options.tileZoomOffset && options.precision === 1 && !options.flat && !options.embed;
const withOverrides = (options: RenderInput, own: Record<string, Change>) => Object.keys(own).length ? {...options, overrides: own} : options;

// The size of each level of detail in this view, with the changes of the visitor. The page measures them after the
// render of the preview, and a newer render stops the measure.
const levelSizes = ref<(number | undefined)[]>([]);
// The size and the number of requests of the first view at each `tileZoomOffset`, with the other changes.
const offsetSizes = ref<({gzip: number; requests: number} | undefined)[]>([]);
// The size of the first view at each step of `precisionSteps`, with the other changes.
const precisionSizes = ref<(number | undefined)[]>([]);
// The first view with the 3D terrain of the style and flat (`terrain: null`), with the other changes.
const terrainSizes = ref<({gzip: number; requests: number; ms: number} | undefined)[]>([]);
// The first view with linked images and with embedded images (`inlineImages`), with the other changes.
const embedSizes = ref<({gzip: number; links: number; requests: number} | undefined)[]>([]);

// A newer request replaces an older one: after each `await`, the page checks that its request is still the newest.
let renderRequest = 0;
async function renderAll(baseToo: boolean) {
    if (!styleJson.value) return;
    const request = ++renderRequest;
    rendering.value = true;
    renderError.value = '';
    try {
        const options = viewOptions();
        if (baseToo || !base.value) {
            // The style as it is: no overrides, and the tiles of the zoom of the render.
            const result = await render({...options, tileZoomOffset: 0, precision: 1, flat: false, embed: false});
            if (request !== renderRequest) return;
            base.value = result;
        }
        const own = overrides.value;
        const result = Object.keys(own).length || !plain(options) ? await render(withOverrides(options, own)) : base.value!;
        if (request !== renderRequest) return;
        mine.value = result;
        moving.value = false;
        rendering.value = false;
        await measureLevels(request);
    } catch (error) {
        if (request !== renderRequest) return;
        moving.value = false;
        renderError.value = `The render failed: ${error instanceof Error ? error.message : error}`;
    } finally {
        if (request === renderRequest) rendering.value = false;
    }
}
async function measureLevels(request: number) {
    const options = viewOptions();
    const sizes: (number | undefined)[] = detailLevels.map(() => undefined);
    levelSizes.value = [...sizes];
    for (const [index, level] of detailLevels.entries()) {
        const own = overridesOf(layers.value, withDetail(layers.value, changes.value, level.id), defaultsAt(options.precision));
        const known = level.id === detail.value ? mine.value : !Object.keys(own).length && plain(options) ? base.value : undefined;
        const result = known ?? await render(withOverrides(options, own));
        if (request !== renderRequest) return;
        sizes[index] = result.gzip;
        levelSizes.value = [...sizes];
    }
    const offsets: ({gzip: number; requests: number} | undefined)[] = tileOffsets.map(() => undefined);
    offsetSizes.value = [...offsets];
    for (const [index, offset] of tileOffsets.entries()) {
        const own = overrides.value;
        const known = offset === options.tileZoomOffset ? mine.value : !Object.keys(own).length && plain({...options, tileZoomOffset: offset}) ? base.value : undefined;
        const result = known ?? await render(withOverrides({...options, tileZoomOffset: offset}, own));
        if (request !== renderRequest) return;
        offsets[index] = {gzip: result.gzip, requests: result.requests};
        offsetSizes.value = [...offsets];
    }
    const steps: (number | undefined)[] = precisionSteps.map(() => undefined);
    precisionSizes.value = [...steps];
    for (const [index, step] of precisionSteps.entries()) {
        const own = overridesOf(layers.value, merged.value, defaultsAt(step));
        const known = step === options.precision ? mine.value : !Object.keys(own).length && plain({...options, precision: step}) ? base.value : undefined;
        const result = known ?? await render(withOverrides({...options, precision: step}, own));
        if (request !== renderRequest) return;
        steps[index] = result.gzip;
        precisionSizes.value = [...steps];
    }
    if (hasTerrain.value) await measureTerrain(request, options);
    if (request !== renderRequest || !mine.value?.links.length && !options.embed) return;
    const embeds: ({gzip: number; links: number; requests: number} | undefined)[] = [undefined, undefined];
    embedSizes.value = [...embeds];
    for (const [index, value] of [false, true].entries()) {
        const result = (value === !!options.embed ? mine.value : undefined) ?? await render(withOverrides({...options, embed: value}, overrides.value));
        if (request !== renderRequest) return;
        embeds[index] = {gzip: result.gzip, links: result.links.length, requests: result.requests};
        embedSizes.value = [...embeds];
    }
}
async function measureTerrain(request: number, options: RenderInput) {
    const flats: ({gzip: number; requests: number; ms: number} | undefined)[] = [undefined, undefined];
    terrainSizes.value = [...flats];
    for (const [index, value] of [false, true].entries()) {
        const own = overrides.value;
        const result = (value === !!options.flat ? mine.value : undefined) ?? await render(withOverrides({...options, flat: value}, own));
        if (request !== renderRequest) return;
        flats[index] = {gzip: result.gzip, requests: result.requests, ms: result.ms};
        terrainSizes.value = [...flats];
    }
}
const suggestedTiles = computed(() => suggestedOffset(offsetSizes.value.map(size => size?.gzip)));
// With tiles of a lower zoom, in use or suggested, the suggested detail is at most "Lighter". The page suggests a level
// only once it knows the suggested offset, so that the suggestion does not change under the pointer.
const suggestedDetail = computed(() => suggestedTiles.value === undefined ? undefined : suggestedLevel(levelSizes.value, tileZoomOffset.value || suggestedTiles.value ? 'lighter' : 'light'));

let timer: ReturnType<typeof setTimeout> | undefined;
// A render of the view without changes that waits is not lost when a change of the settings comes in.
let pendingBase = false;
const later = (baseToo: boolean) => {
    clearTimeout(timer);
    pendingBase ||= baseToo;
    // The sizes of the levels and the offsets are for one view, one style and one set of changes.
    levelSizes.value = [];
    offsetSizes.value = [];
    precisionSizes.value = [];
    terrainSizes.value = [];
    embedSizes.value = [];
    timer = setTimeout(() => { const both = pendingBase; pendingBase = false; renderAll(both); }, 250);
};
// The style is not in this list: a new style loads first, and its layers start the render (the watch of `styleJson`).
watch(() => [center.value[0], center.value[1], zoom.value, width.value, height.value, scheme.value], () => later(true));
watch([tileZoomOffset, precision, flat, embed], () => later(false));
// A link with "ignore=all" ignores `map-jr:ssr` of every layer of the style, which is known once the style loads.
let ignoreAllOnLoad = false;
watch(styleJson, () => {
    if (styleJson.value && !hasTerrain.value) flat.value = false;
    if (ignoreAllOnLoad && styledIds.value.length) { ignoreAllOnLoad = false; ignored.value = new Set(styledIds.value); }
    base.value = mine.value = undefined;
    later(true);
});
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
        changes: merged.value,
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
// The level of detail is a suggestion too, when the page suggests a lighter level than the one in use.
const detailIndex = (id: DetailLevel | undefined) => detailLevels.findIndex(level => level.id === id);
const detailSuggestion = computed(() => {
    const id = suggestedDetail.value;
    if (!id || detailIndex(id) <= detailIndex(detail.value)) return undefined;
    return {id, label: detailLevels[detailIndex(id)]!.label, from: levelSizes.value[detailIndex(detail.value)], to: levelSizes.value[detailIndex(id)]};
});
const tilesSuggestion = computed(() => {
    const offset = suggestedTiles.value;
    if (offset === undefined || offset <= tileZoomOffset.value) return undefined;
    return {offset, from: offsetSizes.value[tileZoomOffset.value], to: offsetSizes.value[offset]};
});
const suggestedStep = computed(() => suggestedPrecision(precisionSizes.value, precision.value, width.value, height.value));
const precisionSuggestion = computed(() => {
    const step = suggestedStep.value;
    if (step === undefined) return undefined;
    return {step, from: precisionSizes.value[precisionSteps.indexOf(precision.value as typeof precisionSteps[number])], to: precisionSizes.value[precisionSteps.indexOf(step as typeof precisionSteps[number])]};
});
const anySuggestion = computed(() => !!base.value && (suggestions.value.length > 0 || !!detailSuggestion.value || !!tilesSuggestion.value || !!precisionSuggestion.value));
function applyAll() {
    const level = detailSuggestion.value?.id;
    const offset = tilesSuggestion.value?.offset;
    apply(suggestions.value);
    if (level) detail.value = level;
    if (offset !== undefined) tileZoomOffset.value = offset;
    if (precisionSuggestion.value) precision.value = precisionSuggestion.value.step;
}
const openGroup = ref<string>();
const changeLabel = (change: Change) => Object.entries(change).map(([key, value]) => key === 'hidden' ? (value ? 'hide' : 'show') : `${key} ${value}`).join(', ');

// --- The layers --------------------------------------------------------------------------------------------------

const filter = ref('');
const showAll = ref(false);
const openLayer = ref<string>();
const rows = computed(() => {
    const word = filter.value.trim().toLowerCase();
    const largest = Math.max(1, ...layers.value.map(layer => base.value?.layers.get(layer.id) ?? 0));
    // The share of a layer is of the whole first view with the changes, as the size line above the preview shows it.
    const total = Math.max(1, mine.value?.bytes ?? 0);
    return layers.value
        .map(layer => ({
            layer,
            before: base.value?.layers.get(layer.id) ?? 0,
            after: mine.value?.layers.get(layer.id) ?? 0,
            largest,
            share: (mine.value?.layers.get(layer.id) ?? 0) / total,
            own: !!changes.value[layer.id] || !!layer.ignored,
            hidden: !!effective(layer, merged.value, 'hidden'),
            styled: Object.keys(layer.style).length > 0,
        }))
        .filter(row => (showAll.value || word || row.before > 0 || row.after > 0 || changes.value[row.layer.id]) && (!word || row.layer.id.toLowerCase().includes(word) || row.layer.sourceLayer?.toLowerCase().includes(word)))
        .sort((a, b) => b.before - a.before || b.after - a.after);
});
const quietLayers = computed(() => layers.value.length - rows.value.length);
// The value that an empty field stands for: the level of detail, the style, or the default of the first view.
const percent = (share: number) => share >= 0.995 ? '100%' : share >= 0.01 ? `${Math.round(share * 100)}%` : share > 0 ? '<1%' : '';
function placeholder(layer: LayerInfo, key: 'minzoom' | 'maxzoom' | 'simplify' | 'minSize' | 'precision') {
    if (key === 'precision') return String(precision.value !== 1 ? precision.value : layer.style.precision ?? defaultsAt(1).precision);
    const value = withDetail([layer], {}, detail.value)[layer.id]?.[key] ?? layer.style[key];
    if (typeof value === 'number') return String(value);
    if (key === 'minzoom') return layer.minzoom !== undefined ? String(layer.minzoom) : '0';
    if (key === 'maxzoom') return layer.maxzoom !== undefined ? String(layer.maxzoom) : '24';
    return layer.type === 'fill' || layer.type === 'fill-extrusion' || layer.type === 'line' || layer.type === 'hillshade' ? String(firstViewDefault(layer.type, key)) : '–';
}
const fieldLabels = {minzoom: 'Min zoom', maxzoom: 'Max zoom', simplify: 'Simplify (px)', minSize: 'Min size (px)', precision: 'Precision (px)'} as const;
const typeIcon: Record<string, string> = {
    fill: 'i-lucide-square', line: 'i-lucide-minus', symbol: 'i-lucide-type', circle: 'i-lucide-circle',
    'fill-extrusion': 'i-lucide-box', raster: 'i-lucide-image', hillshade: 'i-lucide-mountain', background: 'i-lucide-paint-bucket',
};

// --- Every place -------------------------------------------------------------------------------------------------

type PlaceResult = {before?: number; after?: number; error?: string};
const survey = ref<PlaceResult[]>([]);
const surveying = ref(false);
let surveyRequest = 0;
async function checkEveryPlace() {
    const request = ++surveyRequest;
    surveying.value = true;
    survey.value = places.map(() => ({}));
    for (const [index, place] of places.entries()) {
        const options = {...viewOptions(), center: [...place.center] as [number, number], zoom: place.zoom};
        try {
            const before = await render({...options, tileZoomOffset: 0, precision: 1, flat: false, embed: false});
            if (request !== surveyRequest) return;
            const after = Object.keys(overrides.value).length || !plain(options) ? await render(withOverrides(options, overrides.value)) : before;
            if (request !== surveyRequest) return;
            survey.value[index] = {before: before.gzip, after: after.gzip};
        } catch (error) {
            if (request !== surveyRequest) return;
            survey.value[index] = {error: error instanceof Error ? error.message : String(error)};
        }
    }
    surveying.value = false;
}
// The results are for the changes of their time: a new change or style clears them.
watch([overrides, styleInput, width, height, tileZoomOffset, precision, scheme], () => { surveyRequest++; survey.value = []; surveying.value = false; }, {deep: true});
const largestSurvey = computed(() => Math.max(1, ...survey.value.map(row => row.before ?? 0)));

// --- The preview -------------------------------------------------------------------------------------------------

const mode = ref<'first' | 'map' | 'swipe'>('first');
const modes = [{id: 'first', label: 'First view'}, {id: 'map', label: 'Map'}, {id: 'swipe', label: 'Compare'}] as const;
const swipe = ref(50);
const stage = useTemplateRef<HTMLElement>('stage');
const scale = ref(1);
// The width "lg" and above. Below it, the page scrolls over the map, so a touch pans the map only with two fingers.
const wide = ref(true);
let resize: ResizeObserver | undefined;
function fit() {
    const box = stage.value?.parentElement?.getBoundingClientRect();
    if (!box) return;
    // Below the width "lg", the preview is as high as the scaled render, so only the width limits the scale.
    wide.value = matchMedia('(min-width: 1024px)').matches;
    scale.value = Math.min(1, (box.width - 24) / width.value, wide.value ? (box.height - 24) / height.value : Infinity);
}
watch([width, height], () => nextTick(fit));
// The document of the iframe: the first view in an element of the size of the render, as a page has it.
const frameDoc = computed(() => mine.value
    ? `<!doctype html><html><head><meta name="color-scheme" content="light dark"><style>html,body{margin:0;overflow:hidden}</style></head><body><div style="position:relative;width:${width.value}px;height:${height.value}px;overflow:hidden">${mine.value.html}</div></body></html>`
    : '');

// --- The code ----------------------------------------------------------------------------------------------------

const codeOpen = ref(false);
const form = ref<'vue' | 'server' | 'style'>('vue');
const forms = [{id: 'vue', label: 'Vue'}, {id: 'server', label: 'Server'}, {id: 'style', label: 'Style'}] as const;
// With every `map-jr:ssr` of the style ignored and no other change, the code says so with `overrides: false`.
const codeOverrides = computed(() => {
    return ignoresAll.value && !Object.keys(ownOverrides.value).length ? false : overrides.value;
});
const code = computed(() => {
    const options = {style: pasted.value ? 'https://example.com/your-style.json' : styleUrl.value, center: center.value, zoom: zoom.value, width: width.value, height: height.value, tileZoomOffset: tileZoomOffset.value, precision: precision.value, overrides: codeOverrides.value, detail: detail.value, scheme: scheme.value, flat: flat.value, embed: embed.value};
    if (form.value === 'style') {
        const entries = Object.entries(overrides.value);
        const root = precision.value !== 1 ? `// The "metadata" at the root of the style, for each layer that sets no precision:\n${JSON.stringify({metadata: {'map-jr:ssr': {precision: precision.value}}}, null, 2)}\n\n` : '';
        if (!entries.length) return root || '// No changes yet. Each changed layer gets "map-jr:ssr" in its metadata.';
        return `${root}// The "metadata" of each changed layer of the style:\n${JSON.stringify(Object.fromEntries(entries.map(([id, change]) => [id, {metadata: {'map-jr:ssr': ssrWithChange(layers.value.find(layer => layer.id === id)?.style, change)}}])), null, 2)}`;
    }
    return codeOf(form.value, options);
});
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
    await writeAddress();
    await copy(location.href, 'The link');
}

// --- The address -------------------------------------------------------------------------------------------------

async function pack(text: string): Promise<string> {
    const bytes = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// The address comes from anyone: the packed text and the text that it unpacks to are bounded, so that a small link
// cannot unpack to a large text.
async function unpack(packed: string): Promise<string> {
    if (packed.length > 100_000) throw new Error('the changes are too long');
    const bytes = Uint8Array.from(atob(packed.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const parts: Uint8Array[] = [];
    let length = 0;
    for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        length += value.length;
        if (length > 200_000) { reader.cancel().catch(() => undefined); throw new Error('the changes are too long'); }
        parts.push(value);
    }
    return new TextDecoder().decode(await new Blob(parts).arrayBuffer());
}
let addressTimer: ReturnType<typeof setTimeout> | undefined;
async function writeAddress() {
    clearTimeout(addressTimer);
    const params = new URLSearchParams();
    if (!pasted.value && styleUrl.value !== presetStyles[0]!.url) params.set('style', styleUrl.value);
    params.set('view', [zoom.value.toFixed(2), center.value[1].toFixed(5), center.value[0].toFixed(5)].join('/'));
    if (width.value !== 800 || height.value !== 500) params.set('size', `${width.value}x${height.value}`);
    if (tileZoomOffset.value) params.set('offset', String(tileZoomOffset.value));
    if (precision.value !== 1) params.set('precision', String(precision.value));
    if (flat.value) params.set('terrain', 'flat');
    if (embed.value) params.set('images', 'embed');
    if (scheme.value === 'dark') params.set('scheme', 'dark');
    if (detail.value !== 'style') params.set('detail', detail.value);
    if (Object.keys(changes.value).length) params.set('changes', await pack(JSON.stringify(changes.value)));
    if (ignoresAll.value) params.set('ignore', 'all');
    else if (ignored.value.size) params.set('ignore', await pack(JSON.stringify([...ignored.value])));
    history.replaceState(history.state, '', '#' + params.toString().replace(/%2F/g, '/').replace(/%3A/g, ':'));
}
watch([styleUrl, center, zoom, width, height, tileZoomOffset, precision, flat, embed, scheme, detail, changes, ignored], () => {
    clearTimeout(addressTimer);
    addressTimer = setTimeout(writeAddress, 600);
}, {deep: true});

const route = useRoute();
async function readAddress() {
    // (The router has the hash of the address; `location.hash` is empty while the page hydrates. `route.hash` is decoded,
    // so a style URL with "%26" would split at its "&": the page reads the hash of `route.fullPath`, which is not.)
    const hashAt = route.fullPath.indexOf('#');
    const params = new URLSearchParams(hashAt < 0 ? '' : route.fullPath.slice(hashAt + 1));
    const style = params.get('style');
    if (style && /^https?:\/\//i.test(style)) styleUrl.value = style.slice(0, 2000);
    const [z, lat, lng] = (params.get('view') ?? '').split('/').map(Number);
    if ([z, lat, lng].every(Number.isFinite) && z! >= 0 && z! <= 18 && Math.abs(lat!) <= 85 && Math.abs(lng!) <= 1e4) {
        const id = places.find(place => Math.abs(place.zoom - z!) < 0.01 && Math.abs(place.center[0] - lng!) < 1e-4 && Math.abs(place.center[1] - lat!) < 1e-4)?.id ?? '';
        goTo({center: [lng!, lat!], zoom: z!}, id);
    }
    const size = /^(\d{2,4})x(\d{2,4})$/.exec(params.get('size') ?? '');
    if (size) { width.value = Number(size[1]); height.value = Number(size[2]); }
    const offset = Number(params.get('offset'));
    if ([1, 2, 3].includes(offset)) tileZoomOffset.value = offset;
    precision.value = precisionOf(params.get('precision'));
    if (params.get('terrain') === 'flat') flat.value = true;
    if (params.get('images') === 'embed') embed.value = true;
    if (params.get('scheme') === 'dark') scheme.value = 'dark';
    const level = detailLevels.find(item => item.id === params.get('detail'));
    if (level) detail.value = level.id;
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
                if (Object.keys(entry).length && id !== '__proto__') clean[id.slice(0, 200)] = entry;
            }
            changes.value = clean;
        } catch {
            toast.add({title: 'The changes in the address could not be read', color: 'error'});
        }
    }
    const ignore = params.get('ignore');
    if (ignore === 'all') ignoreAllOnLoad = true;
    else if (ignore) {
        try {
            const ids: unknown = JSON.parse(await unpack(ignore));
            if (Array.isArray(ids)) ignored.value = new Set(ids.slice(0, 5000).filter((id): id is string => typeof id === 'string').map(id => id.slice(0, 200)));
        } catch {
            toast.add({title: 'The ignored layers in the address could not be read', color: 'error'});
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
</script>

<template>
  <div class="grid grid-cols-1 pb-20 lg:h-[calc(100dvh-var(--ui-header-height))] lg:grid-cols-[minmax(0,1fr)_26rem] lg:pb-0 xl:grid-cols-[minmax(0,1fr)_30rem]">
    <!-- The style, the place and the preview -->
    <section class="flex min-h-0 min-w-0 flex-col border-muted lg:border-e" aria-label="Preview">
      <div class="flex items-center gap-2 px-4 pt-3">
        <h1 class="font-display text-xl text-highlighted sm:text-2xl">Tune the first view</h1>
        <UPopover :content="{side: 'bottom', align: 'start'}">
          <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-circle-help" aria-label="What this page does" />
          <template #content>
            <div class="max-w-80 space-y-2 p-3 text-sm">
              <p>The server renders the first view of a map as SVG into the page, and the map replaces it a moment later. The fewer bytes the SVG has, the sooner the page shows it.</p>
              <p>Leave out what a reader does not need in that moment, check the size at several places, and copy the result to your map.</p>
              <NuxtLink to="/guide/server-rendering#make-the-server-render-smaller" class="text-primary hover:underline">The guide: Make the server render smaller</NuxtLink>
            </div>
          </template>
        </UPopover>
        <UButton class="ms-auto" size="sm" icon="i-lucide-link" color="neutral" variant="ghost" aria-label="Copy a link to this state" @click="copyLink">
          <span class="hidden sm:inline">Copy link</span>
        </UButton>
      </div>

      <!-- The style and the zoom -->
      <div class="flex items-center gap-2 px-4 pt-3">
        <UDropdownMenu :items="styleMenu" :content="{align: 'start'}">
          <UButton size="sm" color="neutral" variant="outline" icon="i-lucide-palette" trailing-icon="i-lucide-chevron-down" class="min-w-0 max-w-[60vw] sm:max-w-none">
            <span class="truncate">{{ styleName }}</span>
          </UButton>
        </UDropdownMenu>
        <div class="ms-auto flex items-center rounded-sm border border-accented" role="group" aria-label="Zoom of the render">
          <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-minus" aria-label="Zoom out" :disabled="zoom <= 0" @click="zoomTo(Math.ceil(zoom) - 1)" />
          <UDropdownMenu :items="zoomMenu" :content="{align: 'center'}">
            <button type="button" class="figure-text min-w-16 px-1 text-sm text-highlighted" aria-label="Zoom steps">z{{ zoom.toFixed(1) }}</button>
          </UDropdownMenu>
          <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-plus" aria-label="Zoom in" :disabled="zoom >= 18" @click="zoomTo(Math.floor(zoom) + 1)" />
        </div>
      </div>
      <p v-if="styleError && !styleDialog" class="px-4 pt-2 text-sm text-error" role="status">{{ styleError }}</p>

      <!-- The places -->
      <div class="flex gap-1.5 overflow-x-auto px-4 py-3 [mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)] [scrollbar-width:none] lg:[mask-image:none] lg:[scrollbar-width:thin]" role="group" aria-label="Places">
        <button
          v-for="place in places" :key="place.id" type="button" :title="`${place.label}, zoom ${place.zoom}`"
          class="flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors"
          :class="placeId === place.id ? 'border-primary bg-primary/10 text-highlighted' : 'border-muted text-toned hover:border-accented'"
          :aria-pressed="placeId === place.id" @click="goTo(place, place.id)"
        >
          <UIcon :name="place.icon" class="size-4 shrink-0" />
          {{ place.kind }}
        </button>
        <span v-if="!placeId" class="flex shrink-0 items-center gap-1.5 rounded-full border border-primary bg-primary/10 px-3 py-1.5 text-sm text-highlighted">
          <UIcon name="i-lucide-move" class="size-4" /> Your view
        </span>
        <span class="w-6 shrink-0 lg:hidden" aria-hidden="true" />
      </div>

      <!-- The size and the mode of the preview -->
      <div class="flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-muted px-4 py-2" aria-live="polite">
        <div class="flex items-baseline gap-1.5">
          <span class="figure-text text-lg text-highlighted">{{ mine ? formatBytes(mine.gzip) : '…' }}</span>
          <span class="hidden text-xs text-dimmed sm:inline">gzip</span>
          <template v-if="base && mine && base.gzip !== mine.gzip">
            <span class="figure-text hidden text-sm text-dimmed line-through sm:inline">{{ formatBytes(base.gzip) }}</span>
            <span v-if="saved > 0" class="figure-text rounded-sm bg-success/15 px-1.5 text-sm text-success">−{{ Math.round(saved * 100) }}%</span>
            <span v-else class="figure-text rounded-sm bg-warning/15 px-1.5 text-sm text-warning">{{ saved > -1 ? `+${Math.round(-saved * 100)}%` : `${(1 - saved).toFixed(1)}×` }}</span>
          </template>
        </div>
        <span class="hidden text-xs text-dimmed sm:inline">{{ mine ? `${formatBytes(mine.bytes)} raw · ${mine.requests} requests · ${Math.round(mine.ms)} ms` : '' }}<template v-if="mine?.links.length"> · <span class="underline decoration-dotted" :title="`The browser loads ${mine.links.length} linked ${mine.links.length === 1 ? 'image' : 'images'} after the HTML: raster tiles and the icon sheet, which the map loads too. Their bytes are not in the size.`">{{ mine.links.length }} linked {{ mine.links.length === 1 ? 'image' : 'images' }}</span></template></span>
        <UIcon v-if="rendering" name="i-lucide-loader-circle" class="size-4 animate-spin text-dimmed" aria-label="Rendering" />
        <div class="ms-auto flex rounded-sm border border-muted p-0.5" role="group" aria-label="What the preview shows">
          <button
            v-for="choice in modes" :key="choice.id" type="button" class="rounded-sm px-2 py-0.5 text-sm"
            :class="mode === choice.id ? 'bg-elevated text-highlighted' : 'text-muted hover:text-highlighted'"
            :aria-pressed="mode === choice.id" @click="mode = choice.id"
          >
            {{ choice.label }}
          </button>
        </div>
      </div>
      <p v-if="renderError" class="border-b border-muted px-4 py-2 text-sm text-error" role="status">{{ renderError }}</p>

      <!-- The preview -->
      <div class="relative flex flex-1 items-center justify-center overflow-hidden bg-[repeating-conic-gradient(var(--ui-bg-muted)_0_25%,var(--ui-bg)_0_50%)] bg-[length:16px_16px] p-3 lg:min-h-[20rem]">
        <div
          ref="stage" class="relative shrink-0 overflow-hidden shadow-lg ring-1 ring-[var(--ui-border-accented)]"
          :style="{width: width + 'px', height: height + 'px', transform: `scale(${scale})`, margin: `${-(height * (1 - scale)) / 2}px ${-(width * (1 - scale)) / 2}px`}"
        >
          <ClientOnly>
            <MapJr
              v-if="ready && styleJson" ref="liveMap" :map-style="styleInput" :view="mapView" :color-scheme="scheme" :cooperative-gestures="!wide"
              class="absolute inset-0" @update:view="onMapView"
            />
          </ClientOnly>
          <iframe
            v-if="frameDoc && mode !== 'map'" :srcdoc="frameDoc" sandbox="" title="The first view, as the server renders it" tabindex="-1"
            class="pointer-events-none absolute inset-0 size-full border-0 transition-opacity duration-150"
            :class="moving ? 'opacity-0' : 'opacity-100'"
            :style="mode === 'swipe' ? {clipPath: `inset(0 ${100 - swipe}% 0 0)`} : undefined"
          />
          <div
            v-if="!mine" class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-muted"
            :style="{transform: `scale(${1 / scale})`}"
          >
            <UIcon :name="styleError ? 'i-lucide-triangle-alert' : 'i-lucide-loader-circle'" class="size-6" :class="styleError ? 'text-error' : 'animate-spin'" />
            <span class="text-sm">{{ styleError ? 'Choose a style that loads.' : 'Rendering the first view…' }}</span>
          </div>
          <template v-if="mode === 'swipe'">
            <div class="pointer-events-none absolute inset-y-0 w-0.5 bg-primary" :style="{left: swipe + '%'}" aria-hidden="true" />
            <span class="pointer-events-none absolute start-2 top-2 rounded-sm bg-default/90 px-1.5 py-0.5 text-xs" :style="{transform: `scale(${1 / scale})`, transformOrigin: 'top left'}">First view</span>
            <span class="pointer-events-none absolute end-2 top-2 rounded-sm bg-default/90 px-1.5 py-0.5 text-xs" :style="{transform: `scale(${1 / scale})`, transformOrigin: 'top right'}">Map</span>
          </template>
        </div>
      </div>
      <div class="flex items-center gap-3 border-t border-muted px-4 py-2 text-xs text-muted">
        <input v-if="mode === 'swipe'" v-model.number="swipe" type="range" min="0" max="100" class="w-40 accent-[var(--ui-primary)]" aria-label="The border between the first view and the map">
        <span v-else>{{ wide ? 'Drag the map to render another view.' : 'Two fingers move the map.' }}</span>
        <span class="ms-auto">{{ width }} × {{ height }}<template v-if="scale < 1"> at {{ Math.round(scale * 100) }}%</template></span>
      </div>
      <details v-if="ownWarnings.length" class="border-t border-muted px-4 py-2 text-sm">
        <summary class="cursor-pointer text-warning">{{ ownWarnings.length }} {{ ownWarnings.length === 1 ? 'warning' : 'warnings' }} of the render</summary>
        <ul class="mt-2 max-h-40 space-y-1 overflow-y-auto font-mono text-xs text-muted">
          <li v-for="warning in ownWarnings" :key="warning">{{ warning.replace(/^\[map-jr-gl\] /, '') }}</li>
        </ul>
      </details>
    </section>

    <!-- The changes -->
    <section class="flex min-h-0 min-w-0 flex-col lg:overflow-y-auto" aria-label="Changes">
      <div class="flex-1 divide-y divide-muted border-t border-muted lg:border-t-0">
        <!-- 1. Suggestions -->
        <div class="px-4 py-4">
          <div class="mb-2 flex items-center gap-2">
            <h2 class="me-auto text-sm font-semibold text-highlighted">Suggested for this style</h2>
            <UButton v-if="anySuggestion" size="xs" icon="i-lucide-wand-sparkles" @click="applyAll">Apply all</UButton>
          </div>
          <p v-if="!base" class="text-sm text-muted">The suggestions follow the first render.</p>
          <p v-else-if="!anySuggestion" class="flex items-center gap-2 text-sm text-muted">
            <UIcon name="i-lucide-circle-check" class="size-4 text-success" />
            Nothing to suggest for this view.
          </p>
          <ul v-else class="divide-y divide-muted rounded-sm border border-muted">
            <li v-if="detailSuggestion" class="flex items-center gap-2 px-3 py-2">
              <UIcon name="i-lucide-spline" class="size-4 shrink-0 text-dimmed" />
              <span class="min-w-0 flex-1">
                <span class="block text-sm font-medium text-highlighted">Detail: {{ detailSuggestion.label }}</span>
                <span class="block text-xs text-muted">Coarser fills and lines in every layer<template v-if="detailSuggestion.from && detailSuggestion.to">: {{ formatBytes(detailSuggestion.to) }} instead of {{ formatBytes(detailSuggestion.from) }} here</template>.</span>
              </span>
              <UButton size="xs" color="neutral" variant="outline" @click="detail = detailSuggestion.id">Apply</UButton>
            </li>
            <li v-if="tilesSuggestion" class="flex items-center gap-2 px-3 py-2">
              <UIcon name="i-lucide-grid-2x2" class="size-4 shrink-0 text-dimmed" />
              <span class="min-w-0 flex-1">
                <span class="block text-sm font-medium text-highlighted">Tile zoom: {{ tilesSuggestion.offset }} {{ tilesSuggestion.offset === 1 ? 'level' : 'levels' }} lower</span>
                <span class="block text-xs text-muted">Fewer, coarser tiles<template v-if="tilesSuggestion.from && tilesSuggestion.to">: {{ formatBytes(tilesSuggestion.to.gzip) }} and {{ tilesSuggestion.to.requests }} requests instead of {{ formatBytes(tilesSuggestion.from.gzip) }} and {{ tilesSuggestion.from.requests }} here</template>.</span>
              </span>
              <UButton size="xs" color="neutral" variant="outline" @click="tileZoomOffset = tilesSuggestion.offset">Apply</UButton>
            </li>
            <li v-if="precisionSuggestion" class="flex items-center gap-2 px-3 py-2">
              <UIcon name="i-lucide-ruler" class="size-4 shrink-0 text-dimmed" />
              <span class="min-w-0 flex-1">
                <span class="block text-sm font-medium text-highlighted">Precision: {{ precisionSuggestion.step }} px</span>
                <span class="block text-xs text-muted">Shorter numbers in fills and lines; a point moves by 1 px at most<template v-if="precisionSuggestion.from && precisionSuggestion.to">: {{ formatBytes(precisionSuggestion.to) }} instead of {{ formatBytes(precisionSuggestion.from) }} here</template>.</span>
              </span>
              <UButton size="xs" color="neutral" variant="outline" @click="precision = precisionSuggestion.step">Apply</UButton>
            </li>
            <li v-for="group in suggestionGroups" :key="group.kind">
              <div class="flex items-center gap-2 px-3 py-2">
                <button type="button" class="flex min-w-0 flex-1 items-center gap-2 text-start" :aria-expanded="openGroup === group.kind" @click="openGroup = openGroup === group.kind ? undefined : group.kind">
                  <UIcon :name="openGroup === group.kind ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'" class="size-4 shrink-0 text-dimmed" />
                  <span class="min-w-0">
                    <span class="block text-sm font-medium text-highlighted">{{ group.label }} <span class="font-normal text-muted">· {{ group.list.length }}</span></span>
                    <span class="block text-xs text-muted">{{ group.reason }}</span>
                  </span>
                </button>
                <UButton size="xs" color="neutral" variant="outline" @click="apply(group.list)">Apply</UButton>
              </div>
              <ul v-if="openGroup === group.kind" class="space-y-0.5 pb-2 ps-9 pe-3">
                <li v-for="item in group.list" :key="item.layer" class="flex items-center gap-2 text-xs">
                  <code class="min-w-0 flex-1 truncate bg-transparent p-0">{{ item.layer }}</code>
                  <span class="text-muted">{{ changeLabel(item.change) }}</span>
                  <span v-if="item.bytes" class="figure-text w-14 text-end text-dimmed">{{ formatBytes(item.bytes) }}</span>
                  <UButton size="xs" color="neutral" variant="ghost" icon="i-lucide-plus" :aria-label="`Apply to ${item.layer}`" @click="apply([item])" />
                </li>
              </ul>
            </li>
          </ul>
        </div>

        <!-- 2. Detail and tile zoom -->
        <div class="px-4 py-4">
          <h2 class="text-sm font-semibold text-highlighted">Detail</h2>
          <p class="mb-3 text-xs text-muted">How much detail every fill and line layer keeps. The sizes are for this view.</p>
          <div class="grid grid-cols-4 gap-1" role="radiogroup" aria-label="Detail of fills and lines">
            <button
              v-for="(level, index) in detailLevels" :key="level.id" type="button" role="radio" :aria-checked="detail === level.id"
              class="relative rounded-sm border px-1 py-2 text-center transition-colors"
              :class="detail === level.id ? 'border-primary bg-primary/10' : 'border-muted hover:border-accented'"
              @click="detail = level.id"
            >
              <span class="block text-sm font-medium text-highlighted">{{ level.label }}</span>
              <span class="figure-text block text-xs text-muted">{{ levelSizes[index] !== undefined ? formatBytes(levelSizes[index]!) : '…' }}</span>
              <span v-if="suggestedDetail === level.id && level.id !== 'style'" class="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-1.5 text-[10px] font-medium leading-4 text-inverted">Suggested</span>
            </button>
          </div>
          <p class="mt-2 text-xs text-dimmed">{{ detailLevels.find(level => level.id === detail)?.text }}</p>

          <h3 class="mt-5 text-sm font-semibold text-highlighted">Tile zoom</h3>
          <p class="mb-3 text-xs text-muted">The server can build the first view from vector tiles of a lower zoom: it loads fewer tiles and draws coarser shapes and fewer labels. The map loads its own tiles.</p>
          <div class="grid grid-cols-4 gap-1" role="radiogroup" aria-label="Zoom of the tiles of the first view">
            <button
              v-for="(offset, index) in tileOffsets" :key="offset" type="button" role="radio" :aria-checked="tileZoomOffset === offset"
              class="relative rounded-sm border px-1 py-2 text-center transition-colors"
              :class="tileZoomOffset === offset ? 'border-primary bg-primary/10' : 'border-muted hover:border-accented'"
              @click="tileZoomOffset = offset"
            >
              <span class="block text-sm font-medium text-highlighted">{{ offset ? `−${offset}` : 'Same' }}</span>
              <span class="figure-text block text-xs text-muted">{{ offsetSizes[index] ? formatBytes(offsetSizes[index]!.gzip) : '…' }}</span>
              <span class="figure-text block text-[11px] text-dimmed">{{ offsetSizes[index] ? `${offsetSizes[index]!.requests} requests` : '' }}</span>
              <span v-if="suggestedTiles === offset && offset !== 0" class="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-1.5 text-[10px] font-medium leading-4 text-inverted">Suggested</span>
            </button>
          </div>
          <p class="mt-2 text-xs text-dimmed"><code>tileZoomOffset: {{ tileZoomOffset }}</code><template v-if="tileZoomOffset">: vector tiles {{ tileZoomOffset }} {{ tileZoomOffset === 1 ? 'level' : 'levels' }} below the zoom of the view, within the zooms of the source.</template><template v-else>: the tiles of the zoom of the view.</template></p>

          <h3 class="mt-5 text-sm font-semibold text-highlighted">Precision</h3>
          <p class="mb-3 text-xs text-muted">The server rounds the points of fills and lines to a grid of this step in pixels of the render. A larger step writes shorter numbers and moves each point by up to half the step. For an element that the page shows twice as large as the render, take 0.5.</p>
          <div class="grid grid-cols-4 gap-1" role="radiogroup" aria-label="Precision of the points of fills and lines">
            <button
              v-for="(step, index) in precisionSteps" :key="step" type="button" role="radio" :aria-checked="precision === step"
              class="relative rounded-sm border px-1 py-2 text-center transition-colors"
              :class="precision === step ? 'border-primary bg-primary/10' : 'border-muted hover:border-accented'"
              @click="precision = step"
            >
              <span class="block text-sm font-medium text-highlighted">{{ step }} px</span>
              <span class="figure-text block text-xs text-muted">{{ precisionSizes[index] !== undefined ? formatBytes(precisionSizes[index]!) : '…' }}</span>
              <span v-if="suggestedStep === step" class="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-1.5 text-[10px] font-medium leading-4 text-inverted">Suggested</span>
            </button>
          </div>
          <p class="mt-2 text-xs text-dimmed"><code>precision: {{ precision }}</code><template v-if="precision === 1">: the default of a first view, a step of one CSS pixel.</template><template v-else>: points on a grid of {{ precision }} px of the render.</template></p>
          <template v-if="hasTerrain">
            <h3 class="mt-5 text-sm font-semibold text-highlighted">3D terrain</h3>
            <p class="mb-3 text-xs text-muted">The style has 3D terrain. A flat first view loads no elevation tiles for it, and the map adds the terrain when it loads.</p>
            <div class="grid grid-cols-2 gap-1" role="radiogroup" aria-label="3D terrain in the first view">
              <button
                v-for="(value, index) in [false, true]" :key="String(value)" type="button" role="radio" :aria-checked="flat === value"
                class="rounded-sm border px-1 py-2 text-center transition-colors"
                :class="flat === value ? 'border-primary bg-primary/10' : 'border-muted hover:border-accented'"
                @click="flat = value"
              >
                <span class="block text-sm font-medium text-highlighted">{{ value ? 'Flat' : 'As styled' }}</span>
                <span class="figure-text block text-xs text-muted">{{ terrainSizes[index] ? formatBytes(terrainSizes[index]!.gzip) : '…' }}</span>
                <span class="figure-text block text-[11px] text-dimmed">{{ terrainSizes[index] ? `${terrainSizes[index]!.requests} requests · ${Math.round(terrainSizes[index]!.ms)} ms` : '' }}</span>
              </button>
            </div>
            <p v-if="flat" class="mt-2 text-xs text-dimmed"><code>terrain: null</code> of <code>renderFirstView</code>, and <code>ssr: {terrain: null}</code> of the Vue component.</p>
          </template>
          <template v-if="embed || mine?.links.length">
            <h3 class="mt-5 text-sm font-semibold text-highlighted">Linked images</h3>
            <p class="mb-3 text-xs text-muted">The first view links its raster tiles and the icon sheet by URL, and the browser loads them after the HTML, as the map does. Embedded, they are in the HTML, which needs no more requests but is larger.</p>
            <div class="grid grid-cols-2 gap-1" role="radiogroup" aria-label="Linked or embedded images">
              <button
                v-for="(value, index) in [false, true]" :key="String(value)" type="button" role="radio" :aria-checked="embed === value"
                class="rounded-sm border px-1 py-2 text-center transition-colors"
                :class="embed === value ? 'border-primary bg-primary/10' : 'border-muted hover:border-accented'"
                @click="embed = value"
              >
                <span class="block text-sm font-medium text-highlighted">{{ value ? 'Embedded' : 'Linked' }}</span>
                <span class="figure-text block text-xs text-muted">{{ embedSizes[index] ? formatBytes(embedSizes[index]!.gzip) : '…' }}</span>
                <span class="figure-text block text-[11px] text-dimmed">{{ embedSizes[index] ? `${embedSizes[index]!.links} linked ${embedSizes[index]!.links === 1 ? 'image' : 'images'}` : '' }}</span>
              </button>
            </div>
            <p class="mt-2 text-xs text-dimmed"><code>inlineImages: {{ embed }}</code></p>
          </template>
        </div>

        <!-- 3. Layers -->
        <div class="px-4 py-4">
          <div class="mb-2 flex items-center gap-2">
            <h2 class="me-auto text-sm font-semibold text-highlighted">Layers in this view</h2>
            <span class="text-xs text-dimmed">{{ rows.length }} of {{ layers.length }}</span>
          </div>
          <div v-if="styledIds.length" class="mb-2 flex items-center gap-2 rounded-sm bg-elevated px-3 py-2 text-xs text-muted">
            <span class="me-auto">
              <template v-if="ignoresAll">The page ignores <code class="bg-transparent p-0">map-jr:ssr</code> of the style on {{ styledIds.length }} {{ styledIds.length === 1 ? 'layer' : 'layers' }}.</template>
              <template v-else>The style sets <code class="bg-transparent p-0">map-jr:ssr</code> on {{ styledIds.length }} {{ styledIds.length === 1 ? 'layer' : 'layers' }}<template v-if="ignored.size">, and the page ignores it on {{ ignored.size }}</template>.</template>
            </span>
            <UButton size="xs" color="neutral" variant="outline" class="shrink-0" @click="ignore(styledIds, !ignoresAll)">{{ ignoresAll ? 'Use them' : 'Ignore all' }}</UButton>
          </div>
          <UInput v-model="filter" size="sm" icon="i-lucide-search" placeholder="Filter by layer or source layer" class="mb-2 w-full" aria-label="Filter the layers" />
          <p class="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dimmed">
            <span class="flex items-center gap-1"><span class="inline-block h-1 w-3 rounded-full bg-primary" />with your changes</span>
            <span class="flex items-center gap-1"><span class="inline-block h-1 w-3 rounded-full bg-accented" />as styled</span>
            <span>% of the first view (raw)</span>
          </p>
          <ul class="divide-y divide-muted">
            <li v-for="row in rows" :key="row.layer.id">
              <div class="flex items-center gap-1">
                <button
                  type="button" class="flex min-w-0 flex-1 flex-col gap-1 py-2 text-start" :aria-expanded="openLayer === row.layer.id"
                  @click="openLayer = openLayer === row.layer.id ? undefined : row.layer.id"
                >
                  <span class="flex w-full items-center gap-1.5" :class="row.hidden ? 'opacity-50' : ''">
                    <UIcon :name="typeIcon[row.layer.type] ?? 'i-lucide-layers'" class="size-3.5 shrink-0 text-dimmed" />
                    <span class="min-w-0 flex-1 truncate font-mono text-xs text-highlighted">{{ row.layer.id }}</span>
                    <span v-if="row.own" class="size-1.5 shrink-0 rounded-full bg-primary" title="You changed this layer" />
                    <span class="figure-text shrink-0 text-xs">
                      <span v-if="row.before !== row.after" class="text-dimmed line-through">{{ formatBytes(row.before) }}</span>
                      {{ formatBytes(row.after) }}
                    </span>
                    <span class="figure-text w-8 shrink-0 text-end text-xs text-dimmed" :title="`${row.layer.id} is ${percent(row.share)} of the first view`">{{ percent(row.share) }}</span>
                  </span>
                  <span class="block h-1 w-full rounded-full bg-elevated" aria-hidden="true">
                    <span class="relative block h-1 rounded-full bg-accented" :style="{width: (row.before / row.largest * 100) + '%'}">
                      <span class="absolute inset-y-0 start-0 block rounded-full bg-primary" :style="{width: row.before ? Math.min(100, row.after / row.before * 100) + '%' : '0'}" />
                    </span>
                  </span>
                </button>
                <UButton
                  size="sm" color="neutral" variant="ghost" :icon="row.hidden ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                  :class="row.hidden ? 'text-dimmed' : ''" :aria-pressed="row.hidden" :aria-label="`${row.hidden ? 'Show' : 'Hide'} ${row.layer.id} in the first view`"
                  @click="toggleHidden(row.layer)"
                />
              </div>
              <div v-if="openLayer === row.layer.id" class="mb-3 space-y-2 rounded-sm bg-elevated p-3">
                <p class="text-xs break-all text-muted">
                  {{ row.layer.type }}<template v-if="row.layer.sourceLayer"> · source layer <code class="bg-transparent p-0">{{ row.layer.sourceLayer }}</code></template><template v-if="row.styled"> · the style sets <code class="bg-transparent p-0">{{ JSON.stringify(row.layer.style) }}</code></template><template v-if="row.layer.ignored"> · the page ignores <code class="bg-transparent p-0">{{ JSON.stringify(row.layer.ignored) }}</code> of the style</template>
                </p>
                <div class="grid grid-cols-2 gap-2">
                  <label v-for="key in keysOf(row.layer.type)" :key="key" class="space-y-1">
                    <span class="block text-xs text-muted">{{ fieldLabels[key] }}</span>
                    <input
                      type="number" inputmode="decimal" :min="key === 'precision' ? 0.01 : 0" :max="key === 'precision' ? 10 : 200" step="any" :value="changes[row.layer.id]?.[key] ?? ''" :placeholder="placeholder(row.layer, key)"
                      class="w-full rounded-sm border bg-default px-2 py-1 text-sm placeholder:text-dimmed" :class="changes[row.layer.id]?.[key] !== undefined ? 'border-primary' : 'border-accented'"
                      @change="setChange(row.layer.id, key, numberOf($event))"
                    >
                  </label>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs text-dimmed">An empty field uses the value in gray.</span>
                  <UButton v-if="row.styled || row.layer.ignored" class="ms-auto" size="xs" color="neutral" variant="outline" @click="ignore([row.layer.id], !row.layer.ignored)">{{ row.layer.ignored ? 'Use the style' : 'Ignore the style' }}</UButton>
                  <UButton v-if="changes[row.layer.id] || row.layer.ignored" size="xs" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" @click="resetLayer(row.layer.id)">Reset</UButton>
                </div>
              </div>
            </li>
          </ul>
          <button v-if="quietLayers && !filter" type="button" class="mt-2 text-xs text-primary hover:underline" @click="showAll = !showAll">
            {{ showAll ? 'Show only the layers that draw here' : `Show ${quietLayers} layers that draw nothing here` }}
          </button>
        </div>

        <!-- 4. Every place -->
        <div class="px-4 py-4">
          <div class="mb-2 flex items-center gap-2">
            <h2 class="me-auto text-sm font-semibold text-highlighted">Every place</h2>
            <UButton size="xs" color="neutral" variant="outline" icon="i-lucide-gauge" :loading="surveying" :disabled="!styleJson" @click="checkEveryPlace">
              {{ survey.length ? 'Check again' : 'Check' }}
            </UButton>
          </div>
          <p v-if="!survey.length" class="text-xs text-muted">Renders each place with and without your changes, to find where the first view is largest.</p>
          <p v-if="survey.length" class="mb-1 flex flex-wrap items-center gap-x-3 text-xs text-dimmed">
            <span class="flex items-center gap-1"><span class="inline-block h-1.5 w-3 rounded-full bg-primary" />with your changes</span>
            <span class="flex items-center gap-1"><span class="inline-block h-1.5 w-3 rounded-full bg-accented" />as styled</span>
            <span>gzip</span>
          </p>
          <ul v-if="survey.length" class="divide-y divide-muted">
            <li v-for="(row, index) in survey" :key="places[index]!.id">
              <button type="button" class="flex w-full items-center gap-2 py-1.5 text-start hover:bg-elevated" @click="goTo(places[index]!, places[index]!.id)">
                <UIcon :name="places[index]!.icon" class="size-4 shrink-0 text-dimmed" />
                <span class="w-28 shrink-0 truncate text-sm">{{ places[index]!.kind }}</span>
                <span class="h-1.5 flex-1 rounded-full bg-elevated">
                  <span v-if="row.before !== undefined" class="relative block h-1.5 rounded-full bg-accented" :style="{width: row.before / largestSurvey * 100 + '%'}">
                    <span class="absolute inset-y-0 start-0 block rounded-full bg-primary" :style="{width: (row.after ?? 0) / row.before * 100 + '%'}" />
                  </span>
                </span>
                <span class="figure-text w-16 shrink-0 text-end text-xs">
                  <span v-if="row.error" class="text-error" :title="row.error">failed</span>
                  <template v-else-if="row.after !== undefined">{{ formatBytes(row.after) }}</template>
                  <UIcon v-else name="i-lucide-loader-circle" class="size-3.5 animate-spin text-dimmed" />
                </span>
              </button>
            </li>
          </ul>
        </div>

        <!-- 5. Render settings -->
        <details class="group px-4 py-4">
          <summary class="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-highlighted">
            <UIcon name="i-lucide-chevron-right" class="size-4 text-dimmed transition-transform group-open:rotate-90" />
            Render settings
            <span class="ms-auto text-xs font-normal text-dimmed">{{ width }} × {{ height }}<template v-if="scheme === 'dark'"> · dark</template></span>
          </summary>
          <div class="mt-3 space-y-3">
            <div>
              <span class="mb-1 block text-xs text-muted">The size of the map on most screens</span>
              <div class="flex flex-wrap gap-1.5">
                <UButton
                  v-for="item in sizes" :key="item.label" size="xs" :icon="item.icon" color="neutral"
                  :variant="width === item.width && height === item.height ? 'solid' : 'outline'" @click="width = item.width; height = item.height"
                >
                  {{ item.label }}
                </UButton>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3 text-sm">
              <label class="space-y-1">
                <span class="block text-xs text-muted">Width</span>
                <input v-model.number.lazy="width" type="number" inputmode="numeric" min="100" max="4096" step="10" class="w-full rounded-sm border border-accented bg-default px-2 py-1">
              </label>
              <label class="space-y-1">
                <span class="block text-xs text-muted">Height</span>
                <input v-model.number.lazy="height" type="number" inputmode="numeric" min="100" max="4096" step="10" class="w-full rounded-sm border border-accented bg-default px-2 py-1">
              </label>
              <label class="space-y-1">
                <span class="block text-xs text-muted">Color scheme</span>
                <select v-model="scheme" class="w-full rounded-sm border border-accented bg-default px-2 py-1">
                  <option value="light">Light</option><option value="dark">Dark</option>
                </select>
              </label>
            </div>
          </div>
        </details>
      </div>

      <!-- The bar of the code -->
      <div class="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-muted bg-default/95 px-4 py-3 backdrop-blur lg:sticky">
        <div class="min-w-0 text-sm">
          <span class="block truncate text-highlighted">{{ changeSummary }}</span>
          <span v-if="base && mine" class="figure-text block text-xs text-muted">{{ formatBytes(base.gzip) }} → {{ formatBytes(mine.gzip) }} gzip</span>
        </div>
        <UButton v-if="anyChange" size="sm" color="neutral" variant="ghost" icon="i-lucide-rotate-ccw" aria-label="Reset all changes" @click="resetAll" />
        <UButton class="ms-auto" icon="i-lucide-code-xml" @click="codeOpen = true">Get the code</UButton>
      </div>
    </section>

    <!-- The code -->
    <UModal v-model:open="codeOpen" title="Copy to your map" :ui="{content: 'sm:max-w-3xl'}">
      <template #body>
        <div class="space-y-3">
          <div class="flex flex-wrap items-center gap-2">
            <div class="flex rounded-sm border border-muted p-0.5" role="group" aria-label="The form of the code">
              <button
                v-for="choice in forms" :key="choice.id" type="button" class="rounded-sm px-2.5 py-1 text-sm"
                :class="form === choice.id ? 'bg-elevated text-highlighted' : 'text-muted hover:text-highlighted'" :aria-pressed="form === choice.id"
                @click="form = choice.id"
              >
                {{ choice.label }}
              </button>
            </div>
            <UButton v-if="form === 'style'" class="ms-auto" size="sm" color="neutral" variant="outline" icon="i-lucide-download" :disabled="!styleJson" @click="downloadStyle">Style with changes</UButton>
            <UButton :class="form === 'style' ? '' : 'ms-auto'" size="sm" icon="i-lucide-copy" @click="copy(code, 'The code')">Copy</UButton>
          </div>
          <p class="text-sm text-muted">
            <template v-if="form === 'vue'">The <code>ssr</code> prop of <code>MapJr</code> from <code>@map-jr/map-jr-gl/vue</code>. In Nuxt, the module <code>@map-jr/map-jr-gl/nuxt</code> imports the component for you.</template>
            <template v-else-if="form === 'server'"><code>renderFirstView</code> from <code>@map-jr/map-jr-gl/server</code>. Put <code>html</code> into the element of the map before the page script runs. With <code>controls: []</code>, the attribution has the look of the map, and the map takes it over when it loads.</template>
            <template v-else>For a style that you write: <code>map-jr:ssr</code> in the metadata of a layer has the same effect as <code>overrides</code>, and MapLibre GL JS ignores it.</template>
          </p>
          <p v-if="pasted && form !== 'style'" class="text-sm text-warning">Your style was pasted, so the code has a placeholder URL. Replace <code>https://example.com/your-style.json</code> with the URL of your style, or pass the style object.</p>
          <pre class="max-h-[55vh] overflow-auto rounded-sm border border-muted bg-elevated p-3 text-xs"><code>{{ code }}</code></pre>
        </div>
      </template>
    </UModal>

    <!-- Your style -->
    <UModal v-model:open="styleDialog" title="Use your style">
      <template #body>
        <form class="space-y-3" @submit.prevent="submitStyle">
          <label class="block space-y-1">
            <span class="block text-sm text-muted">The URL of a style</span>
            <UInput v-model="urlField" class="w-full" type="url" placeholder="https://example.com/style.json" autofocus />
          </label>
          <label class="block space-y-1">
            <span class="block text-sm text-muted">Or paste the JSON of a style. The link of the page does not keep it.</span>
            <textarea v-model="pasteText" rows="5" class="w-full rounded-sm border border-accented bg-default p-2 font-mono text-xs" placeholder="{&quot;version&quot;: 8, …}" />
          </label>
          <p class="text-xs text-dimmed">The page loads the style, its tiles and its sprite in your browser, so their host must allow requests from other sites (CORS).</p>
          <p v-if="styleError" class="text-sm text-error" role="status">{{ styleError }}</p>
          <div class="flex justify-end gap-2">
            <UButton color="neutral" variant="ghost" @click="styleDialog = false">Cancel</UButton>
            <UButton type="submit">Use this style</UButton>
          </div>
        </form>
      </template>
    </UModal>
  </div>
</template>
